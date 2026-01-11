import WooCommerce from '../../../lib/woocommerce';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { paymentIntentId, items, total, shipping, customer } = req.body;

    // Walidacja danych
    if (!paymentIntentId || !items || !total) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Przygotuj produkty do zamówienia WooCommerce
    const line_items = items.map(item => ({
      product_id: item.id,
      quantity: item.quantity,
      price: item.price
    }));

    // Utwórz zamówienie w WooCommerce
    const orderData = {
      payment_method: 'stripe',
      payment_method_title: 'Stripe',
      set_paid: true,
      billing: {
        first_name: customer?.firstName || 'Gość',
        last_name: customer?.lastName || 'Kupmax',
        email: customer?.email || 'guest@kupmax.pl',
        phone: customer?.phone || '',
        address_1: customer?.address || 'N/A',
        city: customer?.city || 'N/A',
        postcode: customer?.postalCode || '00-000',
        country: customer?.country || 'PL'
      },
      shipping: {
        first_name: customer?.firstName || 'Gość',
        last_name: customer?.lastName || 'Kupmax',
        address_1: customer?.parcelLocker || customer?.address || 'N/A',
        city: customer?.city || 'N/A',
        postcode: customer?.postalCode || '00-000',
        country: customer?.country || 'PL'
      },
      line_items: line_items,
      shipping_lines: shipping ? [
        {
          method_id: shipping.id,
          method_title: shipping.label,
          total: shipping.cost.toString()
        }
      ] : [
        {
          method_id: 'flat_rate',
          method_title: 'Dostawa standardowa',
          total: '0.00'
        }
      ],
      meta_data: [
        {
          key: '_stripe_payment_intent_id',
          value: paymentIntentId
        },
        {
          key: '_order_source',
          value: 'kupmax_retro_portal'
        },
        {
          key: '_customer_notes',
          value: customer?.notes || ''
        },
        {
          key: '_customer_phone',
          value: customer?.phone || ''
        },
        {
          key: '_parcel_locker',
          value: customer?.parcelLocker || ''
        },
        {
          key: '_country',
          value: customer?.country || 'PL'
        }
      ]
    };

    // Utwórz zamówienie przez WooCommerce REST API
    const response = await WooCommerce.post('/wp-json/wc/v3/orders', orderData);

    if (response.status !== 201) {
      throw new Error('Failed to create order in WooCommerce');
    }

    const order = response.data;

    res.status(201).json({
      success: true,
      order: {
        id: order.id,
        number: order.number,
        status: order.status,
        total: order.total,
        date_created: order.date_created,
        payment_method: order.payment_method_title
      },
      message: 'Zamówienie zostało utworzone pomyślnie'
    });

  } catch (error) {
    console.error('Order creation error:', error);
    
    // Bardziej szczegółowe komunikaty błędów
    let errorMessage = 'Internal server error';
    let statusCode = 500;

    if (error.response?.data) {
      // Błąd z WooCommerce API
      errorMessage = error.response.data.message || 'WooCommerce API error';
      statusCode = error.response.status;
    } else if (error.message) {
      errorMessage = error.message;
    }

    res.status(statusCode).json({ 
      error: errorMessage,
      details: error.response?.data || null
    });
  }
}
