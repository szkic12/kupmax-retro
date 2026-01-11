import { CATEGORIES_CONFIG, getCategoryBySlug } from '../../../data/categories-config';
import { WooCommerceAPI } from '../../../lib/woocommerce';

export default async function handler(req, res) {
  const { category, page = 1, per_page = 12 } = req.query;

  // Walidacja parametrów
  if (!category) {
    return res.status(400).json({
      success: false,
      error: 'Category parameter is required'
    });
  }

  const pageNum = parseInt(page);
  const perPageNum = parseInt(per_page);

  if (isNaN(pageNum) || pageNum < 1) {
    return res.status(400).json({
      success: false,
      error: 'Invalid page parameter'
    });
  }

  if (isNaN(perPageNum) || perPageNum < 1 || perPageNum > 100) {
    return res.status(400).json({
      success: false,
      error: 'Invalid per_page parameter (must be between 1 and 100)'
    });
  }

  try {
    // Znajdź kategorię w konfiguracji
    const categoryConfig = getCategoryBySlug(category);
    if (!categoryConfig) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }

    // Najpierw pobierz ID kategorii z WordPress API
    let categoryId = categoryConfig.categoryId;
    
    if (!categoryId) {
      try {
        console.log(`🔍 Fetching category ID for: ${categoryConfig.slug}`);
        const categoriesResponse = await WooCommerceAPI.getCategories({
          slug: categoryConfig.slug,
          per_page: 1
        });
        
        if (categoriesResponse.data && categoriesResponse.data.length > 0) {
          categoryId = categoriesResponse.data[0].id;
          console.log(`✅ Found category ID: ${categoryId} for slug: ${categoryConfig.slug}`);
        } else {
          console.log(`❌ Category not found in WordPress: ${categoryConfig.slug}`);
          return res.status(404).json({
            success: false,
            error: `Category "${categoryConfig.slug}" not found in WordPress`
          });
        }
      } catch (categoryError) {
        console.error(`Error fetching category ID for ${categoryConfig.slug}:`, categoryError);
        return res.status(500).json({
          success: false,
          error: `Failed to fetch category ID: ${categoryError.message}`
        });
      }
    }

    // Pobierz produkty z WooCommerce API z paginacją i sortowaniem
    const params = {
      category: categoryId, // Używamy ID kategorii zamiast slug
      page: pageNum,
      per_page: perPageNum,
      orderby: 'date',
      order: 'desc',
      status: 'publish'
    };

    console.log(`🔍 Fetching products for category ID: ${categoryId}`, params);

    const response = await WooCommerceAPI.getProducts(params);
    
    // Pobierz informacje o paginacji z nagłówków
    const totalProducts = parseInt(response.headers['x-wp-total'] || '0');
    const totalPages = parseInt(response.headers['x-wp-totalpages'] || '0');

    // Formatowanie produktów
    const formattedProducts = response.data.map(product => ({
      id: product.id,
      name: product.name,
      price: product.price,
      regular_price: product.regular_price,
      sale_price: product.sale_price,
      description: product.description,
      short_description: product.short_description,
      images: product.images,
      image: product.images?.[0]?.src || '/images/no-product.png',
      stock_status: product.stock_status,
      stock_quantity: product.stock_quantity,
      categories: product.categories,
      slug: product.slug,
      date_created: product.date_created,
      date_modified: product.date_modified
    }));

    console.log(`✅ Found ${formattedProducts.length} products for category ${categoryConfig.slug} (ID: ${categoryId}), total: ${totalProducts}`);

    res.status(200).json({
      success: true,
      category: {
        ...categoryConfig,
        categoryId: categoryId
      },
      products: formattedProducts,
      pagination: {
        current_page: pageNum,
        per_page: perPageNum,
        total_products: totalProducts,
        total_pages: totalPages,
        has_next: pageNum < totalPages,
        has_prev: pageNum > 1
      }
    });

  } catch (error) {
    console.error('Error fetching products by category:', error);
    
    // Fallback - zwróć puste produkty z informacją o błędzie
    res.status(200).json({
      success: true,
      category: getCategoryBySlug(category),
      products: [],
      pagination: {
        current_page: pageNum,
        per_page: perPageNum,
        total_products: 0,
        total_pages: 0,
        has_next: false,
        has_prev: false
      },
      error: 'Failed to fetch products from WordPress API'
    });
  }
}
