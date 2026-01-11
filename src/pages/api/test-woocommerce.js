import axios from 'axios';

export default async function handler(req, res) {
  const tests = [];
  const baseURL = process.env.WOOCOMMERCE_URL;
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  // Test 1: Basic connection
  try {
    const response = await axios.get(`${baseURL}/wp-json/wp/v2`);
    tests.push({ name: 'WordPress API', status: '✅ OK', data: 'WordPress API accessible' });
  } catch (error) {
    tests.push({ name: 'WordPress API', status: '❌ FAIL', error: error.message });
  }
  
  // Test 2: WooCommerce endpoint exists
  try {
    const response = await axios.get(`${baseURL}/wp-json/wc/v3`);
    tests.push({ name: 'WooCommerce API', status: '✅ OK', data: 'WooCommerce API available' });
  } catch (error) {
    tests.push({ name: 'WooCommerce API', status: '❌ FAIL', error: error.message });
  }
  
  // Test 3: Auth with Basic
  try {
    const response = await axios.get(`${baseURL}/wp-json/wc/v3/products?per_page=1`, {
      auth: {
        username: consumerKey,
        password: consumerSecret
      }
    });
    tests.push({ name: 'Basic Auth', status: '✅ OK', data: `Found ${response.data.length} products` });
  } catch (error) {
    tests.push({ name: 'Basic Auth', status: '❌ FAIL', error: error.response?.data || error.message });
  }
  
  // Test 4: Auth with URL params
  try {
    const response = await axios.get(
      `${baseURL}/wp-json/wc/v3/products?per_page=1&consumer_key=${consumerKey}&consumer_secret=${consumerSecret}`
    );
    tests.push({ name: 'URL Params Auth', status: '✅ OK', data: `Found ${response.data.length} products` });
  } catch (error) {
    tests.push({ name: 'URL Params Auth', status: '❌ FAIL', error: error.response?.data || error.message });
  }
  
  res.status(200).json({
    timestamp: new Date().toISOString(),
    environment: {
      woocommerce_url: baseURL,
      consumer_key_length: consumerKey?.length || 0,
      consumer_secret_length: consumerSecret?.length || 0
    },
    tests
  });
}
