import { saveToCache, readFromCache, CACHE_KEYS } from './cache.js';
import { getRecentPosts } from './posts.js';

// Synchronizuj produkty z WooCommerce
export const syncProducts = async () => {
  try {
    console.log('🔄 Synchronizing products...');
    
    // Próba pobrania produktów z WooCommerce API
    let products = [];
    
    try {
      const response = await fetch(`${process.env.WORDPRESS_API_URL}/wp-json/wc/v3/products?per_page=100`, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${process.env.WOOCOMMERCE_CONSUMER_KEY}:${process.env.WOOCOMMERCE_CONSUMER_SECRET}`).toString('base64')}`
        }
      });

      if (response.ok) {
        products = await response.json();
        console.log(`✅ Fetched ${products.length} products from WooCommerce`);
      } else {
        throw new Error('WooCommerce API error');
      }
    } catch (error) {
      console.log('⚠️ WooCommerce API unavailable, using fallback data');
      // Fallback na przykładowe dane
      products = getFallbackProducts();
    }

    // Formatowanie produktów dla cache
    const formattedProducts = products.map(product => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      description: product.description,
      short_description: product.short_description,
      images: product.images?.map(img => ({
        src: img.src,
        alt: img.alt
      })) || [],
      categories: product.categories?.map(cat => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug
      })) || [],
      stock_status: product.stock_status,
      stock_quantity: product.stock_quantity,
      sku: product.sku,
      permalink: product.permalink,
      date_created: product.date_created,
      date_modified: product.date_modified
    }));

    // Zapisz do cache
    const success = saveToCache(CACHE_KEYS.PRODUCTS, formattedProducts);
    
    if (success) {
      console.log(`✅ Products cache updated: ${formattedProducts.length} products`);
      return formattedProducts;
    } else {
      throw new Error('Failed to save products to cache');
    }
  } catch (error) {
    console.error('❌ Error syncing products:', error);
    throw error;
  }
};

// Synchronizuj posty z WordPress
export const syncPosts = async () => {
  try {
    console.log('🔄 Synchronizing posts...');
    
    let posts = [];
    
    try {
      // Próba pobrania postów przez GraphQL
      const { posts: graphqlPosts } = await getRecentPosts({ 
        count: 50,
        queryIncludes: 'all'
      });
      
      if (graphqlPosts && graphqlPosts.length > 0) {
        posts = graphqlPosts;
        console.log(`✅ Fetched ${posts.length} posts from GraphQL`);
      } else {
        throw new Error('GraphQL returned no posts');
      }
    } catch (error) {
      console.log('⚠️ GraphQL unavailable, using fallback data');
      // Fallback na przykładowe posty
      posts = getFallbackPosts();
    }

    // Formatowanie postów dla cache
    const formattedPosts = posts.map(post => ({
      id: post.databaseId || post.id,
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      date: post.date,
      author: {
        name: post.author?.name || 'Kupmax Team'
      },
      featuredImage: post.featuredImage ? {
        sourceUrl: post.featuredImage.sourceUrl,
        altText: post.featuredImage.altText || post.title
      } : null,
      slug: post.slug,
      categories: post.categories?.nodes?.map(cat => ({
        id: cat.databaseId,
        name: cat.name,
        slug: cat.slug
      })) || []
    }));

    // Zapisz do cache
    const success = saveToCache(CACHE_KEYS.POSTS, formattedPosts);
    
    if (success) {
      console.log(`✅ Posts cache updated: ${formattedPosts.length} posts`);
      return formattedPosts;
    } else {
      throw new Error('Failed to save posts to cache');
    }
  } catch (error) {
    console.error('❌ Error syncing posts:', error);
    throw error;
  }
};

// Synchronizuj wszystkie dane
export const syncAllData = async () => {
  try {
    console.log('🚀 Starting full data synchronization...');
    
    const [products, posts] = await Promise.all([
      syncProducts(),
      syncPosts()
    ]);

    console.log('✅ Full synchronization completed');
    return {
      products: products.length,
      posts: posts.length,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('❌ Full synchronization failed:', error);
    throw error;
  }
};

// Sprawdź czy potrzebna jest synchronizacja
export const needsSync = (key) => {
  const cachedData = readFromCache(key);
  return !cachedData;
};

// Przykładowe dane fallback
const getFallbackProducts = () => [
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

const getFallbackPosts = () => [
  {
    id: 1,
    title: '🎮 NOWA STRONA KUPMAX ONLINE! 🎮',
    content: '<p>Witamy na nowej stronie Kupmax! Przenieśliśmy się do ery internetu i teraz możesz zamawiać nasze produkty online! 🚀</p>',
    excerpt: 'Witamy na nowej stronie Kupmax! Przenieśliśmy się do ery internetu i teraz możesz zamawiać nasze produkty online!',
    date: '2025-09-26T12:00:00',
    author: { name: 'Kupmax Team' },
    featuredImage: {
      sourceUrl: '/images/no-product.png',
      altText: 'Nowa strona Kupmax'
    },
    slug: 'nowa-strona-kupmax-online',
    categories: []
  }
];
