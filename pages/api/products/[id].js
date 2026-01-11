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
    const { id } = req.query;
    
    if (!id) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    // Buduj URL z poprawną walidacją
    let apiUrl;
    try {
      apiUrl = new URL(`/wp-json/wc/v3/products/${id}`, baseURL);
    } catch (urlError) {
      return res.status(500).json({
        error: 'Invalid WOOCOMMERCE_URL',
        message: `URL "${baseURL}" is not valid`,
        details: urlError.message
      });
    }

    console.log('🔍 Fetching product details from:', apiUrl.toString());

    // Próba z Basic Auth
    try {
      const response = await axios.get(apiUrl.toString(), {
        auth: {
          username: consumerKey,
          password: consumerSecret
        },
        timeout: 10000
      });

      const product = response.data;
      
      // Formatuj produkt do naszego formatu
      const formattedProduct = {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        regular_price: product.regular_price,
        sale_price: product.sale_price,
        description: product.description,
        short_description: product.short_description,
        category: product.categories?.[0]?.name || 'Uncategorized',
        category_id: product.categories?.[0]?.id || null,
        image: product.images?.[0]?.src || '/images/no-product.png',
        images: product.images || [],
        stock_status: product.stock_status,
        stock_quantity: product.stock_quantity,
        weight: product.weight,
        dimensions: product.dimensions,
        attributes: product.attributes || [],
        tags: product.tags || [],
        date_created: product.date_created,
        date_modified: product.date_modified
      };

      return res.status(200).json({ product: formattedProduct });

    } catch (authError) {
      console.log('Basic Auth failed, trying URL params...');
      
      // Fallback: URL parameters
      apiUrl.searchParams.set('consumer_key', consumerKey);
      apiUrl.searchParams.set('consumer_secret', consumerSecret);

      const response = await axios.get(apiUrl.toString(), { timeout: 10000 });
      
      const product = response.data;
      
      // Formatuj produkt do naszego formatu
      const formattedProduct = {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        regular_price: product.regular_price,
        sale_price: product.sale_price,
        description: product.description,
        short_description: product.short_description,
        category: product.categories?.[0]?.name || 'Uncategorized',
        category_id: product.categories?.[0]?.id || null,
        image: product.images?.[0]?.src || '/images/no-product.png',
        images: product.images || [],
        stock_status: product.stock_status,
        stock_quantity: product.stock_quantity,
        weight: product.weight,
        dimensions: product.dimensions,
        attributes: product.attributes || [],
        tags: product.tags || [],
        date_created: product.date_created,
        date_modified: product.date_modified
      };

      return res.status(200).json({ product: formattedProduct });
    }

  } catch (error) {
    console.error('🚨 Product Details API Error:', error.message);
    
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
      
      return res.status(error.response.status).json({
        error: 'WooCommerce API Error',
        message: error.response.data?.message || error.response.data || 'Unknown error',
        status: error.response.status
      });
    }
    
    return res.status(500).json({
      error: 'Internal Server Error',
      message: error.message
    });
  }
}
