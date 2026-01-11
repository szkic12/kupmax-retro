import axios from 'axios';

export default async function handler(req, res) {
  // Sprawdź environment variables z fallback
  const baseURL = process.env.WOOCOMMERCE_URL || 'https://api.kupmax.pl';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;

  // Jeśli brakuje kluczy API, zwróć przykładowe kategorie
  if (!consumerKey || !consumerSecret || 
      consumerKey === 'ck_your_consumer_key_here' || 
      consumerSecret === 'cs_your_consumer_secret_here') {
    
    if (!process.env.SILENCE_WC_WARNINGS) {
      console.log('⚠️ WooCommerce API not configured, returning sample categories');
    }
    
    return res.status(200).json([
      {
        id: 1,
        name: 'Przykładowe produkty',
        slug: 'przykladowe-produkty',
        count: 2,
        description: 'Kategoria z przykładowymi produktami',
        image: '/images/category-default.png'
      },
      {
        id: 2,
        name: 'Testowe',
        slug: 'testowe',
        count: 1,
        description: 'Kategoria testowa',
        image: '/images/category-default.png'
      }
    ]);
  }

  try {
    // Buduj URL z walidacją
    let apiUrl;
    try {
      apiUrl = new URL('/wp-json/wc/v3/products/categories', baseURL);
    } catch {
      return res.status(500).json({
        error: 'Invalid WOOCOMMERCE_URL',
        message: `URL "${baseURL}" is not valid`
      });
    }

    apiUrl.searchParams.set('per_page', '50');
    apiUrl.searchParams.set('hide_empty', 'true');

    if (!process.env.SILENCE_WC_WARNINGS) {
      console.log('🔍 Fetching categories from:', apiUrl.toString());
    }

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

    } catch {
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