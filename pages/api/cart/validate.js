import { WooCommerceAPI } from '../../../lib/woocommerce';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { items } = req.body;

    // Walidacja danych wejściowych
    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ error: 'Invalid items array' });
    }

    // Sprawdź stan magazynowy dla każdego produktu
    const validationResults = [];
    const stockErrors = [];

    for (const item of items) {
      if (!item.id || !item.quantity) {
        stockErrors.push({
          product_id: item.id,
          message: 'Brak wymaganych pól: id lub quantity',
          available: 0
        });
        continue;
      }

      try {
        const product = await WooCommerceAPI.getProduct(item.id);
        const productData = product.data;

        const validation = {
          product_id: item.id,
          name: productData.name,
          requested_quantity: item.quantity,
          available_quantity: productData.stock_quantity,
          stock_status: productData.stock_status,
          manage_stock: productData.manage_stock,
          backorders_allowed: productData.backorders !== 'no',
          is_valid: true,
          message: 'Dostępny'
        };

        // Sprawdź czy produkt jest zarządzany magazynem
        if (productData.manage_stock) {
          if (productData.stock_quantity === null) {
            validation.is_valid = false;
            validation.message = 'Brak informacji o stanie magazynowym';
          } else if (item.quantity > productData.stock_quantity) {
            if (productData.backorders === 'no') {
              validation.is_valid = false;
              validation.message = `Dostępne tylko ${productData.stock_quantity} sztuk`;
            } else {
              validation.message = `Dostępne ${productData.stock_quantity} sztuk (backorder allowed)`;
            }
          }
        }

        // Sprawdź status magazynu
        if (productData.stock_status !== 'instock' && productData.backorders === 'no') {
          validation.is_valid = false;
          validation.message = 'Produkt niedostępny';
        }

        // Sprawdź maksymalną ilość (jeśli zdefiniowana)
        if (productData.purchase_note && productData.purchase_note.includes('max')) {
          const maxMatch = productData.purchase_note.match(/max[:\s]*(\d+)/i);
          if (maxMatch && item.quantity > parseInt(maxMatch[1])) {
            validation.is_valid = false;
            validation.message = `Maksymalnie ${maxMatch[1]} sztuk na zamówienie`;
          }
        }

        validationResults.push(validation);

        if (!validation.is_valid) {
          stockErrors.push({
            product_id: item.id,
            name: productData.name,
            message: validation.message,
            available: productData.stock_quantity || 0
          });
        }

      } catch (error) {
        console.error(`Error validating product ${item.id}:`, error);
        stockErrors.push({
          product_id: item.id,
          message: 'Błąd sprawdzania stanu magazynowego',
          available: 0
        });
      }
    }

    // Oblicz całkowitą walidację
    const isValid = stockErrors.length === 0;

    res.status(200).json({
      valid: isValid,
      results: validationResults,
      errors: stockErrors,
      summary: {
        total_items: items.length,
        valid_items: validationResults.filter(r => r.is_valid).length,
        invalid_items: stockErrors.length,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Cart validation error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
}
