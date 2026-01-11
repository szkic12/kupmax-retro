import axios from 'axios';

// Konfiguracja WooCommerce REST API
const WooCommerce = axios.create({
  baseURL: process.env.WOOCOMMERCE_URL || 'https://api.kupmax.pl',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor do dodawania autentykacji do requestów
WooCommerce.interceptors.request.use((config) => {
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;

  if (consumerKey && consumerSecret) {
    // Dodaj parametry autentykacji do URL
    const url = new URL(config.url, config.baseURL);
    url.searchParams.append('consumer_key', consumerKey);
    url.searchParams.append('consumer_secret', consumerSecret);
    config.url = url.toString();
  }

  return config;
});

// Interceptor do obsługi błędów
WooCommerce.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('WooCommerce API Error:', error.response?.data || error.message);
    
    // Przetwórz błędy WooCommerce
    if (error.response?.data) {
      const wooError = error.response.data;
      
      if (wooError.code === 'woocommerce_rest_authentication_error') {
        error.message = 'Błąd autentykacji WooCommerce - sprawdź klucze API';
      } else if (wooError.message) {
        error.message = wooError.message;
      }
    }

    return Promise.reject(error);
  }
);

// Helper functions
export const WooCommerceAPI = {
  // Pobierz produkty
  getProducts: (params = {}) => WooCommerce.get('/wp-json/wc/v3/products', { params }),

  // Pobierz pojedynczy produkt
  getProduct: (id) => WooCommerce.get(`/wp-json/wc/v3/products/${id}`),

  // Utwórz zamówienie
  createOrder: (orderData) => WooCommerce.post('/wp-json/wc/v3/orders', orderData),

  // Pobierz zamówienie
  getOrder: (id) => WooCommerce.get(`/wp-json/wc/v3/orders/${id}`),

  // Aktualizuj zamówienie
  updateOrder: (id, orderData) => WooCommerce.put(`/wp-json/wc/v3/orders/${id}`, orderData),

  // Usuń zamówienie
  deleteOrder: (id) => WooCommerce.delete(`/wp-json/wc/v3/orders/${id}`),

  // Pobierz kategorie
  getCategories: (params = {}) => WooCommerce.get('/wp-json/wc/v3/products/categories', { params }),

  // Pobierz szczegóły mediów (obrazków)
  getMediaDetails: (ids = []) => {
    if (ids.length === 0) return Promise.resolve({ data: [] });
    return WooCommerce.get('/wp-json/wp/v2/media', {
      params: { include: ids.join(',') }
    });
  },

  // Sprawdź stan magazynowy produktu
  checkStock: async (productId) => {
    try {
      const response = await WooCommerce.get(`/wp-json/wc/v3/products/${productId}`);
      const product = response.data;
      
      return {
        stock_quantity: product.stock_quantity,
        stock_status: product.stock_status,
        manage_stock: product.manage_stock,
        backorders: product.backorders
      };
    } catch (error) {
      console.error('Stock check error:', error);
      throw error;
    }
  },

  // Waliduj zamówienie przed finalizacją
  validateOrder: async (items) => {
    const validationErrors = [];

    for (const item of items) {
      try {
        const stockInfo = await WooCommerceAPI.checkStock(item.id);
        
        if (stockInfo.manage_stock && stockInfo.stock_quantity !== null) {
          if (item.quantity > stockInfo.stock_quantity && stockInfo.backorders === 'no') {
            validationErrors.push({
              product_id: item.id,
              message: `Produkt "${item.name}" - dostępne tylko ${stockInfo.stock_quantity} sztuk`,
              available: stockInfo.stock_quantity
            });
          }
        }

        if (stockInfo.stock_status !== 'instock' && stockInfo.backorders === 'no') {
          validationErrors.push({
            product_id: item.id,
            message: `Produkt "${item.name}" jest niedostępny`,
            available: 0
          });
        }
      } catch (error) {
        validationErrors.push({
          product_id: item.id,
          message: 'Błąd sprawdzania stanu magazynowego',
          available: 0
        });
      }
    }

    return validationErrors;
  }
};

export default WooCommerce;
