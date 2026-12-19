(function () {
  try {
    var saved = localStorage.getItem('pxtdarvena_theme') || localStorage.getItem('xelovo_theme');
    var theme = (saved === 'light' || saved === 'dark') ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
