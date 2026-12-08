window.AT = window.AT || {};

AT.utils = (function () {
  const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatPrice(value) {
    return `${money.format(Number(value) || 0)} ₽`;
  }

  function formatDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return dateFormat.format(date);
  }

  function plural(number, forms) {
    const abs = Math.abs(Number(number)) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  function debounce(fn, ms = 250) {
    let timer;
    return function debounced(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  function icon(name, className = 'icon') {
    return `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function normalizePhone(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return null;
    if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
      return `+7${digits.slice(1)}`;
    }
    if (digits.length === 10) return `+7${digits}`;
    return `+${digits}`;
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value ?? ''));
  }

  function formatPhone(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('7')) {
      return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
    }
    return String(value ?? '');
  }

  function shippingFor(subtotal, delivery) {
    if (delivery === 'pickup') return 0;
    if (delivery === 'pvz') return 300;
    return Number(subtotal) >= 10000 ? 0 : 500;
  }

  return {
    escapeHtml,
    formatPrice,
    formatDate,
    plural,
    debounce,
    icon,
    normalizePhone,
    isEmail,
    formatPhone,
    shippingFor,
  };
})();
