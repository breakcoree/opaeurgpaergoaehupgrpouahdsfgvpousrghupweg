AT.api = (function () {
  class ApiError extends Error {
    constructor(status, code, message, fields) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.code = code;
      this.fields = fields;
    }
  }

  async function request(path, options = {}) {
    const { method = 'GET', body } = options;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const headers = {};

    if (AT.store && AT.store.clientId) {
      headers['X-Client-Id'] = AT.store.clientId;
    }
    if (body) {
      headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
      response = await fetch(path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      clearTimeout(timer);
      throw new ApiError(
        0,
        'NETWORK_ERROR',
        'Сервер не отвечает. Попробуйте ещё раз.',
      );
    }
    clearTimeout(timer);

    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      data = null;
    }

    if (!response.ok) {
      const payload = data && data.error ? data.error : {};
      throw new ApiError(
        response.status,
        payload.code || 'HTTP_ERROR',
        payload.message || 'Не удалось выполнить запрос',
        payload.fields,
      );
    }

    return data;
  }

  function query(params) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        search.set(key, value);
      }
    });
    const text = search.toString();
    return text ? `?${text}` : '';
  }

  return {
    ApiError,
    request,
    getProducts(params = {}) {
      return request(`/api/products${query(params)}`);
    },
    async getProduct(id) {
      const data = await request(`/api/products/${encodeURIComponent(id)}`);
      return data.product;
    },
    async createOrder(payload) {
      const data = await request('/api/orders', { method: 'POST', body: payload });
      return data.order;
    },
    async getOrders() {
      const data = await request('/api/orders');
      return data.items;
    },
    async getOrder(id) {
      const data = await request(`/api/orders/${encodeURIComponent(id)}`);
      return data.order;
    },
    async cancelOrder(id) {
      const data = await request(`/api/orders/${encodeURIComponent(id)}/cancel`, {
        method: 'PATCH',
      });
      return data.order;
    },
    async sendMessage(payload) {
      const data = await request('/api/messages', { method: 'POST', body: payload });
      return data.message;
    },
  };
})();
