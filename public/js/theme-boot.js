(function () {
  try {
    var theme = localStorage.getItem('at.theme');
    if (theme !== 'light' && theme !== 'dark') {
      theme = 'light';
    }
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#F7F5F0' : '#141413');
    }
  } catch (error) {
    document.documentElement.dataset.theme = 'light';
  }
})();
