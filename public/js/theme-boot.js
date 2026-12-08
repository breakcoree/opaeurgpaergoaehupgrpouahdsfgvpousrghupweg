(function () {
  try {
    var theme = localStorage.getItem('at.theme');
    if (theme !== 'light' && theme !== 'dark') {
      theme = 'dark';
    }
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#F3EFE7' : '#0B0B0C');
    }
  } catch (error) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
