import axios from 'axios';

export default async function handler(req, res) {
  // Sprawdź environment variables z fallback
  const baseURL = process.env.WOOCOMMERCE_URL || 'https://api.kupmax.pl';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;

  // Jeśli brakuje kluczy API, zwróć przykładowe dane
  if (!consumerKey || !consumerSecret || 
      consumerKey === 'ck_your_consumer_key_here' || 
      consumerSecret === 'cs_your_consumer_secret_here') {
    
    if (!process.env.SILENCE_WC_WARNINGS) {
      console.log('⚠️ WooCommerce API not configured, returning sample data');
    }
    
    return res.status(200).json({
      products: [
        {
          id: 1,
          name: 'Przykładowy produkt 1',
          price: '29.99',
          regular_price: '39.99',
          sale_price: '29.99',
          description: 'To jest przykładowy produkt do testowania',
          image: '/images/no-product.png',
          category: 'Przykładowe',
          slug: 'przykladowy-produkt-1',
          stock_status: 'instock',
          in_stock: true
        },
        {
          id: 2,
          name: 'Przykładowy produkt 2',
          price: '49.99',
          regular_price: '49.99',
          sale_price: null,
          description: 'Kolejny przykładowy produkt',
          image: '/images/no-product.png',
          category: 'Przykładowe',
          slug: 'przykladowy-produkt-2',
          stock_status: 'instock',
          in_stock: true
        }
      ],
      total: 2,
      pages: 1,
      method: 'sample_data',
      message: 'WooCommerce API not configured. Please add your API keys to .env.local'
    });
  }

  try {
    const { page = 1, per_page = 12, category } = req.query;
    
    // Resolve category slug -> ID if needed
    let resolvedCategory = null;
    if (category) {
      const isNumericCategory = !isNaN(Number(category));
      if (isNumericCategory) {
        resolvedCategory = String(category);
      } else {
        // Attempt to resolve slug to category ID via WooCommerce Categories API
        let categoriesUrl;
        try {
          categoriesUrl = new URL('/wp-json/wc/v3/products/categories', baseURL);
        } catch (urlError) {
          return res.status(500).json({
            error: 'Invalid WOOCOMMERCE_URL',
            message: `URL "${baseURL}" is not valid`,
            details: urlError.message
          });
        }
        categoriesUrl.searchParams.set('slug', String(category));
        categoriesUrl.searchParams.set('hide_empty', 'true');
        
        if (!process.env.SILENCE_WC_WARNINGS) {
          console.log('🔎 Resolving category slug to ID:', category);
        }
        
        // Try Basic Auth first
        try {
          const catResp = await axios.get(categoriesUrl.toString(), {
            auth: {
              username: consumerKey,
              password: consumerSecret
            },
            timeout: 8000,
            headers: {
              'User-Agent': 'KupmaxApp/1.0'
            }
          });
          const found = Array.isArray(catResp.data) ? catResp.data[0] : null;
          resolvedCategory = found?.id ? String(found.id) : null;
        } catch {
          // Fallback with URL params
          try {
            categoriesUrl.searchParams.set('consumer_key', consumerKey);
            categoriesUrl.searchParams.set('consumer_secret', consumerSecret);
            const catResp = await axios.get(categoriesUrl.toString(), {
              timeout: 8000,
              headers: {
                'User-Agent': 'KupmaxApp/1.0'
              }
            });
            const found = Array.isArray(catResp.data) ? catResp.data[0] : null;
            resolvedCategory = found?.id ? String(found.id) : null;
          } catch (urlCatErr) {
            if (!process.env.SILENCE_WC_WARNINGS) {
              console.log('❌ Failed to resolve category slug:', urlCatErr.message);
            }
            resolvedCategory = null;
          }
        }
        
        // If slug provided but no category found, return empty results gracefully
        if (!resolvedCategory) {
          return res.status(200).json({
            products: [],
            total: 0,
            pages: 0,
            method: 'resolved_slug_no_match'
          });
        }
      }
    }
    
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
      apiUrl.searchParams.set('category', resolvedCategory || String(category));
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

      if (!process.env.SILENCE_WC_WARNINGS) {
        console.log('✅ Basic Auth success, products found:', response.data.length);
      }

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
      if (!process.env.SILENCE_WC_WARNINGS) {
        console.log('❌ Basic Auth failed:', basicError.message);
      }
      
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

        if (!process.env.SILENCE_WC_WARNINGS) {
          console.log('✅ URL params success, products found:', response.data.length);
        }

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