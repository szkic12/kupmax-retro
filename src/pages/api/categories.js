import axios from 'axios';

export default async function handler(req, res) {
  // Sprawdź environment variables
  const baseURL = process.env.WOOCOMMERCE_URL;
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;

  if (!baseURL || !consumerKey || !consumerSecret) {
    return res.status(500).json({ 
      error: 'Configuration error',
      message: 'Missing environment variables'
    });
  }

  try {
    // Buduj URL z walidacją
    let apiUrl;
    try {
      apiUrl = new URL('/wp-json/wc/v3/products/categories', baseURL);
    } catch (urlError) {
      return res.status(500).json({
        error: 'Invalid WOOCOMMERCE_URL',
        message: `URL "${baseURL}" is not valid`
      });
    }

    apiUrl.searchParams.set('per_page', '50');
    apiUrl.searchParams.set('hide_empty', 'true');

    console.log('🔍 Fetching categories from:', apiUrl.toString());

    // Próba z Basic Auth
    try {
      const response = await axios.get(apiUrl.toString(), {
        auth: {
          username: consumerKey,
          password: consumerSecret
        },
        timeout: 10000
      });

      const formattedCategories = response.data
        .filter(cat => cat.count > 0)
        .map(category => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          count: category.count,
          description: category.description,
          image: category.image?.src || '/images/category-default.png'
        }));

      return res.status(200).json(formattedCategories);

    } catch (basicError) {
      // Fallback: URL parameters
      apiUrl.searchParams.set('consumer_key', consumerKey);
      apiUrl.searchParams.set('consumer_secret', consumerSecret);

      const response = await axios.get(apiUrl.toString(), { timeout: 10000 });

      const formattedCategories = response.data
        .filter(cat => cat.count > 0)
        .map(category => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          count: category.count,
          description: category.description,
          image: category.image?.src || '/images/category-default.png'
        }));

      return res.status(200).json(formattedCategories);
    }

  } catch (error) {
    console.error('🚨 Categories API Error:', error.message);
    return res.status(500).json({ 
      error: 'Failed to fetch categories',
      message: error.message
    });
  }
}
