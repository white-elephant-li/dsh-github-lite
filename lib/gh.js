/**
 * Thin GitHub CLI runner. One spawn per call, no shell (except a .cmd/.bat shim on Windows),
 * hard timeout, bounded output and never any token handling: credentials stay inside `gh`.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

export class GhError extends Error {
  constructor(message, code = 'gh-error', hint = '', extra = {}) {
    super(message);
    this.name = 'GhError';
    this.code = code;
    this.hint = hint;
    Object.assign(this, extra);
  }
}

export function classifyGhError(stderr, exitCode) {
  const text = String(stderr || '');
  if (/not logged into any GitHub hosts|gh auth login|To get started with GitHub CLI/i.test(text)) {
    return {
      code: 'gh-auth',
      message: 'GitHub CLI 尚未登录（或登录已失效）',
      hint: '在终端执行 gh auth login，完成后点击重试。',
    };
  }
  const scope = text.match(/missing required scopes?[: ]+([^\n.]+)/i);
  if (scope) {
    return {
      code: 'gh-scope',
      message: `gh 登录缺少权限：${scope[1].trim()}`,
      hint: `在终端执行: gh auth refresh -h github.com -s ${scope[1].trim().split(/[,\s]+/).filter(Boolean).join(',')}`,
    };
  }
  if (/could not resolve host|dial tcp|i\/o timeout|TLS handshake|connection reset|proxyconnect|EOF/i.test(text)) {
    return {
      code: 'gh-network',
      message: '无法连接 GitHub（网络错误）',
      hint: '请检查网络或代理设置后重试；本地 Git 信息不受影响。',
    };
  }
  if (/rate limit|secondary rate|API rate limit exceeded/i.test(text)) {
    return {
      code: 'gh-rate-limit',
      message: 'GitHub API 速率限制已触发',
      hint: '请稍后重试，或执行 gh auth status 查看当前限额。',
    };
  }
  if (/release not found|no releases?/i.test(text)) {
    return { code: 'gh-not-found', message: '未找到 Release', hint: '' };
  }
  if (/not found|Could not resolve to a (Repository|PullRequest|Issue)|HTTP 404/i.test(text)) {
    return { code: 'gh-not-found', message: 'GitHub 上未找到该对象（可能已删除、改名或无权访问）', hint: '请刷新列表后重试。' };
  }
  const firstLine = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l && !/^GraphQL:?$/i.test(l)) || '';
  return {
    code: 'gh-error',
    message: firstLine ? `gh 执行失败: ${firstLine.slice(0, 300)}` : `gh 执行失败（退出码 ${exitCode}）`,
    hint: '',
  };
}

function quoteWinArg(value) {
  const s = String(value);
  if (!/[\s"&|<>^]/.test(s)) return s;
  return '"' + s.replace(/"/g, '\\"') + '"';
}

function proxyEnv(cfg) {
  const proxy = cfg.proxyUrl || process.env.HTTPS_PROXY || process.env.HTTP_PROXY || '';
  if (!proxy) return {};
  return { HTTPS_PROXY: proxy, HTTP_PROXY: proxy, https_proxy: proxy, http_proxy: proxy };
}

/**
 * @param {{ghPath?:string, defaultTimeoutMs?:number, maxOutputChars?:number, proxyUrl?:string}} cfg
 */
export function createGh(cfg) {
  const ghPath = cfg.ghPath || 'gh';
  const defaultTimeout = cfg.defaultTimeoutMs || 30000;
  const defaultMaxBytes = Math.max(32768, (cfg.maxOutputChars || 24000) * 4);

  function run(args, opts = {}) {
    const timeoutMs = opts.timeoutMs || defaultTimeout;
    const maxBytes = opts.maxBytes || defaultMaxBytes;
    const cwd = opts.cwd || process.cwd();
    const env = {
      ...process.env,
      ...proxyEnv(cfg),
      GH_PROMPT_DISABLED: '1',
      GH_NO_UPDATE_NOTIFIER: '1',
      CLICOLOR: '0',
      CLICOLOR_FORCE: '0',
      NO_COLOR: '1',
      GH_PAGER: 'cat',
      GH_FORCE_TTY: '0',
      GH_MDWIDTH: '120',
      AGENT_ENV_INJECTION: undefined,
      ...(opts.env || {}),
    };
    delete env.AGENT_ENV_INJECTION;
    if (!env.GH_HOST) env.GH_HOST = 'github.com';

    const lower = ghPath.toLowerCase();
    const isShim = process.platform === 'win32' && (lower.endsWith('.cmd') || lower.endsWith('.bat'));
    let command = ghPath;
    let argv = args;
    let shell = false;
    let verbatim = false;
    if (isShim) {
      // cmd.exe requires backslash paths; resolve the shim once so a relative ghPath works.
      const full = path.resolve(ghPath);
      const comspec = process.env.ComSpec || 'cmd.exe';
      command = comspec;
      argv = ['/d', '/s', '/c', `""${full}" ${args.map(quoteWinArg).join(' ')}"`];
      verbatim = true;
    }

    return new Promise((resolve, reject) => {
      let child;
      try {
        child = spawn(command, argv, { cwd, env, windowsHide: true, shell, windowsVerbatimArguments: verbatim });
      } catch (err) {
        reject(new GhError(`无法启动 GitHub CLI（${ghPath}）：${err.message}`, 'gh-missing', '请安装 GitHub CLI 并确认 ghPath 配置正确。'));
        return;
      }
      const out = [];
      const errOut = [];
      let outBytes = 0;
      let truncated = false;
      let settled = false;
      let timer;

      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn(value);
      };
      const kill = () => {
        try { child.kill(); } catch { /* already gone */ }
      };
      timer = setTimeout(() => {
        kill();
        finish(reject, new GhError(`gh ${args[0] || ''} 执行超时（${Math.round(timeoutMs / 1000)}s）`, 'gh-timeout', '可稍后重试，或检查网络。', { stdout: Buffer.concat(out).toString('utf8') }));
      }, timeoutMs);

      child.stdout.on('data', (chunk) => {
        if (outBytes + chunk.length > maxBytes) {
          if (opts.allowTruncate) {
            const room = maxBytes - outBytes;
            if (room > 0) out.push(chunk.subarray(0, room));
            outBytes = maxBytes;
            truncated = true;
            return;
          }
          truncated = true;
          kill();
          finish(reject, new GhError('gh 输出超过上限，已中止。请缩小查询范围（更少的 limit 或更精确的字段）。', 'gh-output-limit', ''));
          return;
        }
        out.push(chunk);
        outBytes += chunk.length;
      });
      child.stderr.on('data', (chunk) => {
        if (errOut.reduce((n, b) => n + b.length, 0) < 16384) errOut.push(chunk);
      });
      child.on('error', (err) => {
        if (err && err.code === 'ENOENT') {
          finish(reject, new GhError(`未检测到 GitHub CLI（${ghPath}）`, 'gh-missing', '请安装 GitHub CLI：https://cli.github.com ，然后执行 gh auth login；如不在 PATH 中可在插件配置里设置 ghPath。', { enoent: true }));
        } else {
          finish(reject, new GhError(`启动 gh 失败：${err.message}`, 'gh-missing', ''));
        }
      });
      child.on('close', (code) => {
        const stdout = Buffer.concat(out).toString('utf8');
        const stderr = Buffer.concat(errOut).toString('utf8');
        if (truncated && opts.allowTruncate) {
          finish(resolve, { stdout, stderr, truncated: true, code });
          return;
        }
        if (code === 0 || opts.allowFailure) {
          finish(resolve, { stdout, stderr, truncated, code: code ?? 0 });
          return;
        }
        const info = classifyGhError(stderr || stdout, code);
        finish(reject, new GhError(info.message, info.code, info.hint, { stderr, stdout, exitCode: code }));
      });
      if (opts.signal) {
        if (opts.signal.aborted) { kill(); finish(reject, new GhError('操作已取消', 'cancelled', '')); return; }
        opts.signal.addEventListener('abort', () => { kill(); finish(reject, new GhError('操作已取消', 'cancelled', '')); }, { once: true });
      }
      if (opts.input !== undefined) {
        child.stdin.end(String(opts.input));
      } else {
        child.stdin.end();
      }
    });
  }

  async function json(args, opts = {}) {
    const res = await run(args, { ...opts, maxBytes: opts.maxBytes || Math.max(defaultMaxBytes, 4 * 1024 * 1024), allowTruncate: false });
    const text = res.stdout.trim();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      throw new GhError(`gh 返回了无法解析的 JSON（${args.slice(0, 3).join(' ')}）`, 'gh-bad-json', '');
    }
  }

  return { run, json, ghPath };
}

export function workspaceCwdForHost(exec) {
  if (exec?.host?.cwd) return exec.host.cwd;
  if (exec?.cwd) return exec.cwd;
  return process.cwd();
}

export function relativeCwd(base, rel) {
  if (!rel) return base;
  if (path.isAbsolute(rel)) return rel;
  return path.resolve(base, rel);
}
