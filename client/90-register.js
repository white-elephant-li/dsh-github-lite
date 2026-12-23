
    // ================================================================ plugin registration
    function SidebarIcon(props) {
      const size = (props && props.size) || 16;
      return h('span', { className: 'ghl-sidebar-glyph', style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, h(Icon, { name: 'github', size }));
    }
    function GuideIcon(props) { return h(Icon, { name: 'github', size: (props && props.size) || 16 }); }

    const inject = ['slots', 'sidebarRightTabs', 'sidebarRight'];
    function apply(ctx) {
      // Styles: one scoped <style> node, removed on dispose.
      ctx.effect(() => {
        let el = document.getElementById(CSS_ID);
        if (!el) {
          el = document.createElement('style');
          el.id = CSS_ID;
          el.setAttribute('data-plugin', PLUGIN_ID);
          document.head.appendChild(el);
        }
        el.textContent = STYLES;
        return () => {
          const node = document.getElementById(CSS_ID);
          if (node && node.getAttribute('data-plugin') === PLUGIN_ID) node.remove();
        };
      }, 'github-lite: styles');

      // Left navigation entry + main workspace panel.
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'github-lite', order: 19, label: 'GitHub' }, SidebarIcon));
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'github-lite' }, Dashboard));

      // Session right sidebar tab type + body + title.
      try {
        if (ctx.sidebarRightTabs && typeof ctx.sidebarRightTabs.register === 'function') {
          ctx.effect(() => ctx.sidebarRightTabs.register({
            id: 'dsh-github-lite',
            kind: 'github-lite',
            priority: 'extension',
            title: () => 'GitHub',
            guide: [{
              id: 'workspace.github-lite',
              order: 40,
              title: () => 'GitHub 仓库',
              description: () => '查看当前工作区仓库的本地 Git、未提交改动、PR、Issues 与 Actions',
              icon: GuideIcon,
            }],
          }), 'github-lite: rightbar tab type');
        }
      } catch (err) { console.warn('[dsh-github-lite] 注册右栏标签类型失败：', err && err.message ? err.message : err); }

      ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: 'dsh-github-lite' }, Rightbar));
      ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: 'dsh-github-lite' }, RightbarTitle));

      if (typeof console !== 'undefined' && console.info) console.info('[dsh-github-lite] web client ready: dashboard (main key "github-lite") + right sidebar tab (kind "github-lite")');
    }

    return { name: PLUGIN_ID, inject, apply };
  },
});
