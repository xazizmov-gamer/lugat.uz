(() => {
  const key = 'lugat-theme';
  const buttons = [...document.querySelectorAll('[data-theme-toggle]')];
  const setTheme = theme => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(key, theme);
    buttons.forEach(button => {
      button.setAttribute('aria-label', theme === 'dark' ? "Yorug' mavzuga o'tish" : "Qorong'i mavzuga o'tish");
      const label = button.querySelector('span');
      if (label) label.textContent = theme === 'dark' ? "Yorug' mavzu" : "Qorong'i mavzu";
    });
  };
  setTheme(localStorage.getItem(key) || 'light');
  buttons.forEach(button => button.addEventListener('click', () =>
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')));
})();
