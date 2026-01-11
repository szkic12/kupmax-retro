export default async function handler(req, res) {
  // Sprawdzamy wszystkie możliwe przyczyny problemów
  const diagnostics = {
    timestamp: new Date().toISOString(),
    environment: {
      node_version: process.version,
      woocommerce_url: process.env.WOOCOMMERCE_URL || 'NOT_SET',
      has_consumer_key: !!process.env.WC_CONSUMER_KEY,
      has_consumer_secret: !!process.env.WC_CONSUMER_SECRET,
      key_length: process.env.WC_CONSUMER_KEY?.length || 0
    },
    tests: []
  };
  
  // Test 1: Environment variables
  if (!process.env.WC_CONSUMER_KEY || !process.env.WC_CONSUMER_SECRET) {
    diagnostics.tests.push({
      name: 'Environment Variables',
      status: '❌ FAIL',
      error: 'Missing WC_CONSUMER_KEY or WC_CONSUMER_SECRET'
    });
    return res.status(500).json(diagnostics);
  }
  
  // Test 2: Basic WordPress API
  try {
    const wpResponse = await fetch(`${process.env.WOOCOMMERCE_URL}/wp-json/wp/v2`);
    if (wpResponse.ok) {
      diagnostics.tests.push({
        name: 'WordPress REST API',
        status: '✅ OK'
      });
    } else {
      throw new Error(`HTTP ${wpResponse.status}`);
    }
  } catch (error) {
    diagnostics.tests.push({
      name: 'WordPress REST API',
      status: '❌ FAIL',
      error: error.message
    });
  }
  
  // Test 3: WooCommerce API existence
  try {
    const wcResponse = await fetch(`${process.env.WOOCOMMERCE_URL}/wp-json/wc/v3`);
    diagnostics.tests.push({
      name: 'WooCommerce API Endpoint',
      status: wcResponse.ok ? '✅ OK' : '⚠️ WARNING',
      details: `HTTP ${wcResponse.status}`
    });
  } catch (error) {
    diagnostics.tests.push({
      name: 'WooCommerce API Endpoint',
      status: '❌ FAIL',
      error: error.message
    });
  }
  
  // Test 4: Authentication via URL parameters  
  try {
    const authUrl = `${process.env.WOOCOMMERCE_URL}/wp-json/wc/v3/products?per_page=1&consumer_key=${process.env.WC_CONSUMER_KEY}&consumer_secret=${process.env.WC_CONSUMER_SECRET}`;
    
    const authResponse = await fetch(authUrl);
    const authData = await authResponse.json();
    
    if (authResponse.ok) {
      diagnostics.tests.push({
        name: 'WooCommerce Authentication',
        status: '✅ OK',
        details: `Found ${authData.length} products`
      });
    } else {
      diagnostics.tests.push({
        name: 'WooCommerce Authentication',
        status: '❌ FAIL',
        error: authData.message || `HTTP ${authResponse.status}`,
        details: authData
      });
    }
  } catch (error) {
    diagnostics.tests.push({
      name: 'WooCommerce Authentication',
      status: '❌ FAIL',
      error: error.message
    });
  }
  
  res.status(200).json(diagnostics);
}