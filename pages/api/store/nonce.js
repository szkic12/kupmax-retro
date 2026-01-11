import axios from 'axios';

export default async function handler(req, res) {
  const baseURL = process.env.WOOCOMMERCE_URL || 'https://api.kupmax.pl';

  try {
    console.log('🔑 Nonce API - Starting nonce fetch...');
    
    // Pobierz nonce z WordPress - spróbuj różnych endpointów
    const endpoints = [
      `${baseURL}/wp-json/wc/store/v1/cart`,
      `${baseURL}/wp-json/wc/store/v1`,
      `${baseURL}/wp-json/wc/store/v1/cart/items`
    ];
    
    let nonce = null;
    let lastResponse = null;
    
    for (const endpoint of endpoints) {
      console.log('🔑 Trying endpoint:', endpoint);
      
      try {
        const response = await axios.get(endpoint, {
          validateStatus: () => true,
          headers: {
            'User-Agent': 'KupmaxFrontend/1.0'
          }
        });
        
        lastResponse = response;
        console.log('🔑 Response status:', response.status);
        console.log('🔑 Response headers:', Object.keys(response.headers));
        
        // Sprawdź różne możliwe nagłówki nonce
        nonce = response.headers['x-wc-store-api-nonce'] || 
                response.headers['x-wp-nonce'] || 
                response.headers['nonce'] ||
                response.headers['x-wc-nonce'];
        
        if (nonce) {
          console.log('🔑 Found nonce:', nonce);
          break;
        }
        
        // Sprawdź czy nonce jest w odpowiedzi
        if (response.data && response.data.nonce) {
          nonce = response.data.nonce;
          console.log('🔑 Found nonce in response:', nonce);
          break;
        }
        
      } catch (endpointErr) {
        console.log('🔑 Endpoint failed:', endpointErr.message);
        continue;
      }
    }

    if (nonce) {
      console.log('🔑 Returning nonce:', nonce);
      return res.status(200).json({ nonce });
    } else {
      console.log('🔑 No nonce found in any endpoint');
      return res.status(500).json({ 
        error: 'Nonce not found',
        message: 'Could not retrieve nonce from any WordPress endpoint',
        lastResponse: lastResponse ? {
          status: lastResponse.status,
          headers: Object.keys(lastResponse.headers),
          data: lastResponse.data
        } : null
      });
    }

  } catch (err) {
    console.error('🔑 Nonce fetch error:', err.message);
    return res.status(500).json({ 
      error: 'Failed to fetch nonce',
      message: err.message 
    });
  }
}
