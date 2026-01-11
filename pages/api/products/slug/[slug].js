import fs from 'fs';
import path from 'path';

const CACHE_DIR = path.join(process.cwd(), 'data', 'cache');
const CACHE_KEYS = {
  PRODUCTS: 'products',
  POSTS: 'posts',
  CATEGORIES: 'categories',
  PAGES: 'pages'
};

// Helper functions
const readFromCache = (key) => {
  try {
    const cacheFile = path.join(CACHE_DIR, `${key}.json`);
    
    if (!fs.existsSync(cacheFile)) {
      return null;
    }

    const cacheData = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    
    // Sprawdź czy cache nie wygasł (24 godziny)
    if (Date.now() - cacheData.timestamp > 24 * 60 * 60 * 1000) {
      return null;
    }

    return cacheData.data;
  } catch (error) {
    console.error(`Error reading cache ${key}:`, error);
    return null;
  }
};

const needsSync = (key) => {
  return !readFromCache(key);
};

const syncProducts = async () => {
  try {
    console.log('🔄 Syncing products...');
    
    // Próba pobrania produktów z WooCommerce API
    let products = [];
    
    try {
      console.log('🔄 Attempting to fetch products from WooCommerce...');
      const response = await fetch('https://api.kupmax.pl/wp-json/wc/v3/products?per_page=100', {
        headers: {
          'Authorization': 'Basic ' + Buffer.from('ck_2bea1cd6151778d6f0ba515f8d4621585b9c0c46:cs_f956336c76898d707003debc1de7991cd6fa1e57').toString('base64')
        }
      });

      console.log('📡 Response status:', response.status);
      
      if (response.ok) {
        products = await response.json();
        console.log(`✅ Fetched ${products.length} products from WooCommerce`);
        
        if (products.length === 0) {
          console.log('⚠️ WooCommerce returned 0 products, using fallback data');
          products = [
            {
              id: 12345,
              name: 'Pędzel Angielski KAEM Płaski 50mm',
              slug: 'pedzel-angielski-kaem-plaski-5905061005122',
              price: '14.00',
              description: '<p>Profesjonalny pędzel angielski KAEM o szerokości 50mm. Idealny do malowania dużych powierzchni. Włosie syntetyczne zapewnia równomierne nakładanie farby.</p>',
              short_description: 'Profesjonalny pędzel angielski 50mm',
              images: [
                {
                  src: '/images/no-product.png',
                  alt: 'Pędzel Angielski KAEM'
                }
              ],
              categories: [
                {
                  id: 1,
                  name: 'Narzędzia',
                  slug: 'narzedzia'
                },
                {
                  id: 2,
                  name: 'Pędzle',
                  slug: 'pedzle'
                }
              ],
              stock_status: 'instock',
              stock_quantity: 25,
              sku: 'KAEM-50MM-001',
              permalink: '/shop/pedzel-angielski-kaem-plaski-5905061005122/',
              date_created: '2025-09-26T12:00:00',
              date_modified: '2025-09-26T12:00:00'
            }
          ];
        }
      } else {
        console.log('❌ WooCommerce API error:', response.status, response.statusText);
        throw new Error('WooCommerce API error: ' + response.status);
      }
    } catch (error) {
      console.log('⚠️ WooCommerce API unavailable, using fallback data:', error.message);
      products = [
        {
          id: 12345,
          name: 'Pędzel Angielski KAEM Płaski 50mm',
          slug: 'pedzel-angielski-kaem-plaski-5905061005122',
          price: '14.00',
          description: '<p>Profesjonalny pędzel angielski KAEM o szerokości 50mm. Idealny do malowania dużych powierzchni. Włosie syntetyczne zapewnia równomierne nakładanie farby.</p>',
          short_description: 'Profesjonalny pędzel angielski 50mm',
          images: [
            {
              src: '/images/no-product.png',
              alt: 'Pędzel Angielski KAEM'
            }
          ],
          categories: [
            {
              id: 1,
              name: 'Narzędzia',
              slug: 'narzedzia'
            },
            {
              id: 2,
              name: 'Pędzle',
              slug: 'pedzle'
            }
          ],
          stock_status: 'instock',
          stock_quantity: 25,
          sku: 'KAEM-50MM-001',
          permalink: '/shop/pedzel-angielski-kaem-plaski-5905061005122/',
          date_created: '2025-09-26T12:00:00',
          date_modified: '2025-09-26T12:00:00'
        }
      ];
    }

    // Zapisz do cache
    const cacheData = {
      data: products,
      timestamp: Date.now(),
      ttl: 24 * 60 * 60 * 1000
    };

    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }

    fs.writeFileSync(
      path.join(CACHE_DIR, `${CACHE_KEYS.PRODUCTS}.json`),
      JSON.stringify(cacheData, null, 2)
    );

    console.log(`✅ Products cache updated: ${products.length} products`);
    return products;
  } catch (error) {
    console.error('❌ Error syncing products:', error);
    throw error;
  }
};

export default async function handler(req, res) {
  const { slug } = req.query;

  try {
    // Sprawdź czy potrzebna jest synchronizacja
    if (needsSync(CACHE_KEYS.PRODUCTS)) {
      console.log('🔄 Cache empty, syncing products...');
      await syncProducts();
    }

    // Pobierz produkty z cache
    const cachedProducts = readFromCache(CACHE_KEYS.PRODUCTS);
    
    if (!cachedProducts || !Array.isArray(cachedProducts)) {
      return res.status(500).json({
        success: false,
        error: 'Products cache unavailable'
      });
    }

    // Znajdź produkt po slug
    const product = cachedProducts.find(p => p.slug === slug);
    
    if (product) {
      // Formatowanie produktu dla frontendu
      const formattedProduct = {
        id: product.id,
        name: product.name,
        price: product.price,
        description: product.description,
        short_description: product.short_description,
        images: product.images,
        categories: product.categories?.map(cat => cat.name) || [],
        stock_status: product.stock_status,
        stock_quantity: product.stock_quantity,
        sku: product.sku,
        slug: product.slug,
        permalink: product.permalink
      };

      return res.status(200).json({
        success: true,
        product: formattedProduct,
        source: 'cache'
      });
    } else {
      return res.status(404).json({
        success: false,
        error: 'Product not found in cache',
        availableSlugs: cachedProducts.map(p => p.slug).slice(0, 10) // Dla debugowania
      });
    }
  } catch (error) {
    console.error('Error fetching product from cache:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch product',
      message: error.message
    });
  }
}
