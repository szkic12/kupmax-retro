<?php
/**
 * Plugin Name: KupMax Advanced Box Shipping
 * Version:     3.0.0
 * Description: Zaawansowana wysyłka wielu przewoźników z algorytmem 3D / FFD
 * Requires PHP: 8.4
 * WC requires at least: 10.1
 */

if ( ! defined( 'ABSPATH' ) ) exit;

/* ---------- aktywacja / dezaktywacja ---------- */
register_activation_hook( __FILE__, 'kas_activate' );
function kas_activate() {
    global $wpdb;
    $table = $wpdb->prefix . 'kupmax_boxes';
    $charset = $wpdb->get_charset_collate();

    $sql = "CREATE TABLE IF NOT EXISTS $table (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(128) NOT NULL,
        courier VARCHAR(50) NOT NULL,
        length INT NOT NULL,
        width  INT NOT NULL,
        height INT NOT NULL,
        weight_max DECIMAL(8,2) NOT NULL,
        price DECIMAL(8,2) NOT NULL,
        INDEX idx_courier (courier),
        INDEX idx_dims  (length,width,height),
        INDEX idx_weight (weight_max)
    ) $charset;";
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    dbDelta( $sql );

    /* domyślne dane – tylko przy pierwszej instalacji */
    if ( ! $wpdb->get_var( "SELECT COUNT(*) FROM $table" ) ) {
        $rows = [
            // KURIER DO DOMU - Aktualne ceny wrzesień 2025
        ['InPost Kurier XS', 'inpost', 400, 230, 40, 3, 17.99],
        ['InPost Kurier A', 'inpost', 640, 380, 80, 10, 21.99],
        ['InPost Kurier B', 'inpost', 640, 380, 190, 20, 23.99],
        ['InPost Kurier C', 'inpost', 640, 380, 410, 25, 27.99],
    
        ['DHL Kurier XS', 'dhl', 350, 250, 70, 5, 18.99],
        ['DHL Kurier S', 'dhl', 600, 350, 120, 15, 21.99],
        ['DHL Kurier M', 'dhl', 640, 380, 250, 25, 24.99],
        ['DHL Kurier L', 'dhl', 640, 380, 410, 31.5, 27.99],
    
        ['DPD Kurier XS', 'dpd', 380, 270, 50, 3, 16.99],
        ['DPD Kurier S', 'dpd', 600, 380, 100, 10, 19.99],
        ['DPD Kurier M', 'dpd', 640, 380, 200, 20, 22.99],
        ['DPD Kurier L', 'dpd', 640, 380, 380, 30, 25.99],
    
        // PACZKOMATY - Po podwyżkach 2025
        ['InPost Paczkomat A', 'inpost_paczkomat', 640, 380, 80, 8, 15.99],
        ['InPost Paczkomat B', 'inpost_paczkomat', 640, 380, 190, 20, 17.99],
        ['InPost Paczkomat C', 'inpost_paczkomat', 640, 380, 410, 25, 19.99],
    
        ['DHL Box S', 'dhl_box', 460, 360, 80, 10, 16.99],
        ['DHL Box M', 'dhl_box', 460, 360, 190, 20, 18.99],
        ['DHL Box L', 'dhl_box', 460, 360, 300, 25, 21.99],
    
        ['DPD Pickup XS', 'dpd_pickup', 350, 250, 60, 5, 14.99],
        ['DPD Pickup S', 'dpd_pickup', 500, 380, 120, 15, 17.99],
        ['DPD Pickup M', 'dpd_pickup', 600, 400, 250, 25, 19.99],
    
        // EUROPA/ŚWIAT - Międzynarodowe 2025
        ['InPost Europa S', 'inpost_europa', 600, 350, 200, 10, 44.99],
        ['InPost Europa M', 'inpost_europa', 640, 380, 350, 25, 47.99],
        ['InPost Europa L', 'inpost_europa', 640, 380, 410, 30, 51.99],
    
        ['DHL Europa S', 'dhl_europa', 600, 400, 200, 15, 48.99],
        ['DHL Europa M', 'dhl_europa', 600, 400, 350, 25, 52.99],
        ['DHL Europa L', 'dhl_europa', 600, 400, 400, 31.5, 56.99],
    
        ['DPD Europa S', 'dpd_europa', 580, 380, 180, 10, 46.99],
        ['DPD Europa M', 'dpd_europa', 600, 400, 300, 25, 49.99],
        ['DPD Europa L', 'dpd_europa', 600, 400, 400, 30, 53.99],
        ];
        foreach ( $rows as $r ) {
            $wpdb->insert( $table, [
                'name' => $r[0], 'courier' => $r[1], 'length' => $r[2],
                'width' => $r[3], 'height' => $r[4], 'weight_max' => $r[5],
                'price' => $r[6],
            ] );
        }
    }
}

register_uninstall_hook( __FILE__, 'kas_uninstall' );
function kas_uninstall() {
    global $wpdb;
    $wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}kupmax_boxes" );
}

/* ---------- wc ---------- */
add_action( 'plugins_loaded', static function () {
    if ( ! class_exists( 'WooCommerce' ) ) return;
    require_once __DIR__ . '/class-shipping-method.php';
    require_once __DIR__ . '/admin-page.php';

    add_filter( 'woocommerce_shipping_methods', static function ( $m ) {
        $m['kupmax_advanced'] = 'WC_KupMax_Advanced';
        return $m;
    } );
} );

/* gdy klient zmieni ilość w koszyku, odświeżamy wysyłkę */
add_action( 'wp_ajax_nopriv_woocommerce_update_order_review', 'kas_invalidate_transient', 5 );
add_action( 'wp_ajax_woocommerce_update_order_review',        'kas_invalidate_transient', 5 );
function kas_invalidate_transient() {
    delete_transient( 'kas_boxes' );
}

/* REST API dla frontendu */
add_action('rest_api_init', function () {
    register_rest_route('kupmax/v1', '/shipping-calculate', array(
        'methods' => 'POST',
        'callback' => 'kupmax_api_calculate_shipping',
        'permission_callback' => '__return_true',
        'args' => array(
            'items' => array('required' => true),
            'delivery_type' => array('default' => 'home')
        )
    ));
});

function kupmax_api_calculate_shipping($request) {
    global $wpdb;
    
    $items = $request->get_param('items');
    $delivery_type = $request->get_param('delivery_type');
    
    // Filtruj pudełka według typu dostawy
    $courier_filter = '';
    switch($delivery_type) {
        case 'parcel_locker':
            // Tylko paczkomaty
            $courier_filter = "AND courier IN ('inpost_paczkomat', 'dhl_box', 'dpd_pickup')";
            break;
        case 'international':
            // Tylko wysyłka międzynarodowa
            $courier_filter = "AND courier IN ('inpost_europa', 'dhl_europa', 'dpd_europa')";
            break;
        default: // 'home'
            // Tylko kurierzy do domu
            $courier_filter = "AND courier IN ('inpost', 'dhl', 'dpd')";
    }
    
    $table = $wpdb->prefix . 'kupmax_boxes';
    $boxes = $wpdb->get_results("SELECT * FROM $table WHERE 1=1 $courier_filter ORDER BY courier, price ASC");
    
    if (empty($boxes)) {
        return rest_ensure_response(array('options' => array(), 'error' => 'Brak dostępnych opcji wysyłki'));
    }
    
    // Przygotuj przedmioty do algorytmu pakowania
    $processed_items = array();
    foreach ($items as $item) {
        $qty = $item['quantity'] ?? 1;
        
        // Domyślne wymiary jeśli nie podane (mm)
        $length = max(1, ($item['length'] ?? 10) * 10); // cm -> mm
        $width = max(1, ($item['width'] ?? 10) * 10);
        $height = max(1, ($item['height'] ?? 1) * 10);
        $weight = max(0.01, ($item['weight'] ?? 0.1) * $qty); // kg
        
        $processed_items[] = array(
            'l' => $length,
            'w' => $width, 
            'h' => $height * $qty, // wysokość * ilość (ułożenie)
            'g' => $weight,
            'original' => $item
        );
    }
    
    // Grupuj pudełka według kuriera
    $grouped_boxes = array();
    foreach ($boxes as $box) {
        $box->vol = $box->length * $box->width * $box->height;
        $courier_name = kas_get_courier_display_name($box->courier);
        $grouped_boxes[$courier_name][] = $box;
    }
    
    $shipping_options = array();
    
    // Oblicz dla każdego kuriera
    foreach ($grouped_boxes as $courier_display => $courier_boxes) {
        // Sortuj pudełka od najtańszych
        usort($courier_boxes, function($a, $b) { return $a->price <=> $b->price; });
        
        $bins = kas_ffd_pack($processed_items, $courier_boxes);
        
        // Sprawdź czy wszystkie produkty się zmieściły
        $placed_count = 0;
        foreach ($bins as $bin) {
            $placed_count += count($bin['items']);
        }
        
        if ($placed_count < count($processed_items)) {
            continue; // Ten kurier nie może przewieźć wszystkich produktów
        }
        
        $total_cost = array_sum(array_column($bins, 'cost'));
        
        $label = $courier_display . ' - ' . number_format($total_cost, 2, ',', '') . ' zł';
        if (count($bins) > 1) {
            $label .= ' (' . count($bins) . ' paczki)';
        }
        
        $shipping_options[] = array(
            'id' => 'kupmax_' . strtolower(str_replace(' ', '_', $courier_display)),
            'courier' => strtolower(str_replace(' ', '_', $courier_display)),
            'label' => $label,
            'cost' => $total_cost,
            'packages' => count($bins),
            'boxes' => array_map(function($bin) {
                return array(
                    'name' => $bin['box']->name,
                    'cost' => $bin['cost'],
                    'items' => count($bin['items'])
                );
            }, $bins)
        );
    }
    
    // Sortuj według ceny
    usort($shipping_options, function($a, $b) { return $a['cost'] <=> $b['cost']; });
    
    return rest_ensure_response(array(
        'options' => $shipping_options,
        'itemsCount' => count($processed_items)
    ));
}

function kas_get_courier_display_name($courier) {
    $names = array(
        'inpost' => 'InPost',
        'dhl' => 'DHL', 
        'dpd' => 'DPD',
        'inpost_paczkomat' => 'InPost Paczkomat',
        'dhl_box' => 'DHL Box',
        'dpd_pickup' => 'DPD Pickup',
        'inpost_europa' => 'InPost Europa',
        'dhl_europa' => 'DHL Europa',
        'dpd_europa' => 'DPD Europa'
    );
    return $names[$courier] ?? $courier;
}

function kas_ffd_pack($items, $boxes) {
    // Sortuj przedmioty od największych (według objętości)
    usort($items, function($a, $b) {
        return ($b['l'] * $b['w'] * $b['h']) <=> ($a['l'] * $a['w'] * $a['h']);
    });
    
    $bins = array();
    
    foreach ($items as $item) {
        $placed = false;
        
        // Próbuj umieścić w istniejącym pudełku
        foreach ($bins as &$bin) {
            $item_vol = $item['l'] * $item['w'] * $item['h'];
            
            // Sprawdź ograniczenia
            if ($bin['vol'] + $item_vol > $bin['box_vol']) continue;
            if ($bin['weight'] + $item['g'] > $bin['box']->weight_max) continue;
            
            // Próbuj wszystkie rotacje
            foreach (kas_get_rotations($item) as $rotation) {
                if ($rotation['l'] <= $bin['box']->length &&
                    $rotation['w'] <= $bin['box']->width &&
                    $rotation['h'] <= $bin['box']->height) {
                    
                    $bin['items'][] = $item;
                    $bin['weight'] += $item['g'];
                    $bin['vol'] += $item_vol;
                    $placed = true;
                    break;
                }
            }
            if ($placed) break;
        }
        
        // Jeśli nie zmieścił się w żadnym pudełku, stwórz nowe
        if (!$placed) {
            $box_found = false;
            
            foreach ($boxes as $box) {
                $item_vol = $item['l'] * $item['w'] * $item['h'];
                $box_vol = $box->length * $box->width * $box->height;
                
                foreach (kas_get_rotations($item) as $rotation) {
                    if ($rotation['l'] <= $box->length &&
                        $rotation['w'] <= $box->width &&
                        $rotation['h'] <= $box->height &&
                        $item['g'] <= $box->weight_max &&
                        $item_vol <= $box_vol) {
                        
                        $bins[] = array(
                            'box' => $box,
                            'items' => array($item),
                            'weight' => $item['g'],
                            'vol' => $item_vol,
                            'box_vol' => $box_vol,
                            'cost' => $box->price,
                        );
                        $box_found = true;
                        break 2;
                    }
                }
            }
        }
    }
    
    return $bins;
}

function kas_get_rotations($item) {
    $l = $item['l'];
    $w = $item['w'];
    $h = $item['h'];
    return array(
        array('l' => $l, 'w' => $w, 'h' => $h),
        array('l' => $l, 'w' => $h, 'h' => $w),
        array('l' => $w, 'w' => $l, 'h' => $h),
        array('l' => $w, 'w' => $h, 'h' => $l),
        array('l' => $h, 'w' => $l, 'h' => $w),
        array('l' => $h, 'w' => $w, 'h' => $l),
    );
}