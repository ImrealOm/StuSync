(() => {
  try {
    const stored = localStorage.getItem('stusync-theme');
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="color-scheme"]');
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved =
      stored === 'light'
        ? 'light'
        : stored === 'system'
          ? systemDark
            ? 'dark'
            : 'light'
          : 'dark';
    root.classList.remove('light', 'dark');
    root.classList.add(resolved);
    if (meta) {
      meta.setAttribute('content', stored === 'system' ? 'light dark' : resolved);
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolved === 'dark' ? '#09090b' : '#fafafa');
    }
  } catch {
    document.documentElement.classList.add('dark');
  }
})();
