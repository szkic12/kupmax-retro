import axios from 'axios';

export default async function handler(req, res) {
  const baseURL = process.env.WOOCOMMERCE_URL || 'https://api.kupmax.pl';
  const targetBase = new URL('/wp-json/wc/store/v1', baseURL).toString().replace(/\/$/, '');

  try {
    const method = req.method;
    const clientCookies = req.headers.cookie || '';

    if (method === 'GET') {
      const url = `${targetBase}/cart`;
      const upstream = await axios.get(url, {
        headers: {
          Cookie: clientCookies,
          'User-Agent': 'KupmaxFrontend/1.0'
        },
        validateStatus: () => true
      });

      const setCookie = upstream.headers['set-cookie'];
      if (setCookie) res.setHeader('set-cookie', setCookie);
      return res.status(upstream.status).json(upstream.data);
    }

    if (method === 'POST') {
      const { product_id, quantity = 1, variation, cart_key } = req.body || {};

      console.log('🛒 Cart API - Adding product:', { product_id, quantity, variation, cart_key });
      console.log('🛒 Cart API - Target URL:', `${targetBase}/cart/add-item`);

      // Add item
      const addUrl = `${targetBase}/cart/add-item`;
      const payload = { id: product_id, quantity };
      if (variation) payload.variation = variation;
      if (cart_key) payload.cart_key = cart_key;

      console.log('🛒 Cart API - Payload:', payload);

      const upstream = await axios.post(addUrl, payload, {
        headers: {
          Cookie: clientCookies,
          'Content-Type': 'application/json',
          'User-Agent': 'KupmaxFrontend/1.0',
          'X-WC-Store-API-Nonce': req.headers['x-wc-store-api-nonce'] || ''
        },
        validateStatus: () => true
      });

      console.log('🛒 Cart API - Response status:', upstream.status);
      console.log('🛒 Cart API - Response data:', upstream.data);

      const setCookie = upstream.headers['set-cookie'];
      if (setCookie) res.setHeader('set-cookie', setCookie);
      return res.status(upstream.status).json(upstream.data);
    }

    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    console.error('Store API cart proxy error:', err.message);
    return res.status(500).json({ error: 'Cart proxy failed', message: err.message });
  }
}
