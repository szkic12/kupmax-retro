import axios from 'axios';

export default async function handler(req, res) {
  // Sprawdź environment variables
  const baseURL = process.env.WOOCOMMERCE_URL;
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;

  // Walidacja environment variables
  if (!baseURL) {
    return res.status(500).json({ 
      error: 'WOOCOMMERCE_URL not configured',
      message: 'Missing environment variable: WOOCOMMERCE_URL'
    });
  }

  if (!consumerKey || !consumerSecret) {
    return res.status(500).json({ 
      error: 'WooCommerce credentials not configured',
      message: 'Missing WC_CONSUMER_KEY or WC_CONSUMER_SECRET'
    });
  }

  try {
    const { page = 1, per_page = 12, category } = req.query;
    
    // Buduj URL z poprawną walidacją
    let apiUrl;
    try {
      apiUrl = new URL('/wp-json/wc/v3/products', baseURL);
    } catch (urlError) {
      return res.status(500).json({
        error: 'Invalid WOOCOMMERCE_URL',
        message: `URL "${baseURL}" is not valid`,
        details: urlError.message
      });
    }

    // Dodaj parametry query
    apiUrl.searchParams.set('page', page.toString());
    apiUrl.searchParams.set('per_page', per_page.toString());
    apiUrl.searchParams.set('status', 'publish');
    
    if (category) {
      apiUrl.searchParams.set('category', category);
    }

    console.log('🔍 Trying to fetch from:', apiUrl.toString());

    // Próba z Basic Auth
    try {
      const response = await axios.get(apiUrl.toString(), {
        auth: {
          username: consumerKey,
          password: consumerSecret
        },
        timeout: 10000,
        headers: {
          'User-Agent': 'KupmaxApp/1.0'
        }
      });

      console.log('✅ Basic Auth success, products found:', response.data.length);

      const formattedProducts = response.data.map(product => ({
        id: product.id,
        name: product.name,
        price: product.price,
        regular_price: product.regular_price,
        sale_price: product.sale_price,
        description: product.short_description || product.description,
        image: product.images[0]?.src || '/images/no-product.png',
        category: product.categories[0]?.name || 'Uncategorized',
        slug: product.slug,
        stock_status: product.stock_status,
        in_stock: product.stock_status === 'instock'
      }));

      return res.status(200).json({
        products: formattedProducts,
        total: response.headers['x-wp-total'] || formattedProducts.length,
        pages: response.headers['x-wp-totalpages'] || 1,
        method: 'basic_auth'
      });

    } catch (basicError) {
      console.log('❌ Basic Auth failed:', basicError.message);
      
      // Fallback: URL parameters
      try {
        apiUrl.searchParams.set('consumer_key', consumerKey);
        apiUrl.searchParams.set('consumer_secret', consumerSecret);

        const response = await axios.get(apiUrl.toString(), {
          timeout: 10000,
          headers: {
            'User-Agent': 'KupmaxApp/1.0'
          }
        });

        console.log('✅ URL params success, products found:', response.data.length);

        const formattedProducts = response.data.map(product => ({
          id: product.id,
          name: product.name,
          price: product.price,
          regular_price: product.regular_price,
          sale_price: product.sale_price,
          description: product.short_description || product.description,
          image: product.images[0]?.src || '/images/no-product.png',
          category: product.categories[0]?.name || 'Uncategorized',
          slug: product.slug,
          stock_status: product.stock_status,
          in_stock: product.stock_status === 'instock'
        }));

        return res.status(200).json({
          products: formattedProducts,
          total: response.headers['x-wp-total'] || formattedProducts.length,
          pages: response.headers['x-wp-totalpages'] || 1,
          method: 'url_params'
        });

      } catch (urlError) {
        console.error('❌ Both auth methods failed');
        throw new Error(`Both auth methods failed. Basic: ${basicError.message}, URL: ${urlError.message}`);
      }
    }

  } catch (error) {
    console.error('🚨 WooCommerce API Error:', error.message);
    
    return res.status(500).json({ 
      error: 'Failed to fetch products',
      message: error.message,
      debug_info: {
        woocommerce_url: baseURL,
        has_credentials: !!(consumerKey && consumerSecret),
        timestamp: new Date().toISOString()
      }
    });
  }
}
