import { CATEGORIES_CONFIG } from '../../data/categories-config';
import { WooCommerceAPI } from '../../lib/woocommerce';

export default async function handler(req, res) {
  const { page = 1, per_page = 12 } = req.query; // Zwiększamy do 12 zdjęć na raz

  const pageNum = parseInt(page);
  const perPageNum = parseInt(per_page);

  if (isNaN(pageNum) || pageNum < 1) {
    return res.status(400).json({
      success: false,
      error: 'Invalid page parameter'
    });
  }

  if (isNaN(perPageNum) || perPageNum < 1 || perPageNum > 50) {
    return res.status(400).json({
      success: false,
      error: 'Invalid per_page parameter (must be between 1 and 50)'
    });
  }

  try {
    // Cache dla ID kategorii - zapiszemy je w globalnym obiekcie
    if (!global.categoryIdsCache) {
      global.categoryIdsCache = {};
    }

    const categoryIds = [];
    
    for (const category of CATEGORIES_CONFIG) {
      let categoryId = category.categoryId || global.categoryIdsCache[category.slug];
      
      if (!categoryId) {
        try {
          const categoriesResponse = await WooCommerceAPI.getCategories({
            slug: category.slug,
            per_page: 1
          });
          
          if (categoriesResponse.data && categoriesResponse.data.length > 0) {
            categoryId = categoriesResponse.data[0].id;
            category.categoryId = categoryId;
            global.categoryIdsCache[category.slug] = categoryId;
          }
        } catch (categoryError) {
          console.error(`Error fetching category ID for ${category.slug}:`, categoryError);
          continue;
        }
      }
      
      if (categoryId) {
        categoryIds.push(categoryId);
      }
    }

    if (categoryIds.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No valid categories found in WordPress'
      });
    }

    const params = {
      category: categoryIds.join(','),
      page: pageNum,
      per_page: perPageNum,
      orderby: 'date',
      order: 'desc',
      status: 'publish'
    };

    const response = await WooCommerceAPI.getProducts(params);
    
    const totalProducts = parseInt(response.headers['x-wp-total'] || '0');
    const totalPages = parseInt(response.headers['x-wp-totalpages'] || '0');
    const products = response.data;

    // --- NOWA LOGIKA POBIERANIA WYMIARÓW ---
    const allImageIds = products.flatMap(p => p.images ? p.images.map(img => img.id) : []);
    let mediaDetailsMap = new Map();

    if (allImageIds.length > 0) {
      const mediaResponse = await WooCommerceAPI.getMediaDetails(allImageIds);
      mediaResponse.data.forEach(media => {
        if (media.media_details?.width && media.media_details?.height) {
          mediaDetailsMap.set(media.id, {
            width: media.media_details.width,
            height: media.media_details.height
          });
        }
      });
    }

    const allPhotos = [];
    products.forEach(product => {
      if (product.images && product.images.length > 0) {
        product.images.forEach((image, index) => {
          const dimensions = mediaDetailsMap.get(image.id);
          allPhotos.push({
            id: `${product.id}-${image.id}`,
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            imageUrl: image.src,
            altText: image.alt || product.name,
            isMainImage: index === 0,
            productCategories: product.categories,
            width: dimensions ? dimensions.width : 800, // Domyślna szerokość
            height: dimensions ? dimensions.height : 800, // Domyślna wysokość
          });
        });
      }
    });

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');

    res.status(200).json({
      success: true,
      photos: allPhotos,
      pagination: {
        current_page: pageNum,
        per_page: perPageNum,
        total_products: totalProducts,
        total_pages: totalPages,
        has_next: pageNum < totalPages,
        has_prev: pageNum > 1
      },
      categories: CATEGORIES_CONFIG.map(cat => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        categoryId: cat.categoryId
      }))
    });

  } catch (error) {
    console.error('Error fetching photos:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch photos from WordPress API',
      message: error.message
    });
  }
}
