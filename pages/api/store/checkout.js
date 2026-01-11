import axios from 'axios';

export default async function handler(req, res) {
  const baseURL = process.env.WOOCOMMERCE_URL || 'https://api.kupmax.pl';
  const targetBase = new URL('/wp-json/wc/store/v1', baseURL).toString().replace(/\/$/, '');

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const clientCookies = req.headers.cookie || '';
    const body = req.body || {};

    // Minimal billing data for testing; replace on UI
    const payload = {
      billing_address: body.billing_address || {
        first_name: body.first_name || 'Gość',
        last_name: body.last_name || 'Kupmax',
        address_1: body.address_1 || 'N/A',
        city: body.city || 'N/A',
        postcode: body.postcode || '00-000',
        country: body.country || 'PL',
        email: body.email || 'guest@example.com'
      },
      shipping_address: body.shipping_address || undefined,
      payment_method: body.payment_method || 'cod',
      payment_data: body.payment_data || {},
      customer_note: body.customer_note || ''
    };

    const url = `${targetBase}/checkout`;
    const upstream = await axios.post(url, payload, {
      headers: {
        Cookie: clientCookies,
        'Content-Type': 'application/json',
        'User-Agent': 'KupmaxFrontend/1.0',
        'X-WC-Store-API-Nonce': req.headers['x-wc-store-api-nonce'] || ''
      },
      validateStatus: () => true
    });

    const setCookie = upstream.headers['set-cookie'];
    if (setCookie) res.setHeader('set-cookie', setCookie);
    return res.status(upstream.status).json(upstream.data);
  } catch (err) {
    console.error('Store API checkout proxy error:', err.message);
    return res.status(500).json({ error: 'Checkout proxy failed', message: err.message });
  }
}
