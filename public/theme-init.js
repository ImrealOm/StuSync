(() => {
  try {
    const stored = localStorage.getItem('stusync-theme');
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="color-scheme"]');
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
  } catch {
    document.documentElement.classList.add('dark');
  }
})();
