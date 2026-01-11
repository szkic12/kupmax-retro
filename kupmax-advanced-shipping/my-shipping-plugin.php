register_activation_hook(__FILE__, 'msp_create_shipping_boxes_table');

function msp_create_shipping_boxes_table() {
    global $wpdb;

    $table_name = $wpdb->prefix . 'shipping_boxes';      // automatyczny prefix
    $charset_collate = $wpdb->get_charset_collate();

    $sql = "CREATE TABLE IF NOT EXISTS $table_name (
        id int(11) NOT NULL AUTO_INCREMENT,
        courier varchar(20) NOT NULL,
        box_name varchar(5) NOT NULL,
        length int(11) NOT NULL,
        width int(11) NOT NULL,
        height int(11) NOT NULL,
        price decimal(10,2) NOT NULL,
        PRIMARY KEY  (id)
    ) $charset_collate;";

    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    dbDelta($sql);

    // --- wstaw domyślne dane tylko gdy tabela była pusta ---
    $count = $wpdb->get_var("SELECT COUNT(*) FROM $table_name");
    if ($count == 0) {
        $defaults = [
    // InPost
    ['inpost', 'XS', 400, 230,  40,  11.99],
    ['inpost', 'S',  640, 380,  80,  14.50],
    ['inpost', 'M',  640, 380, 150,  17.50],
    ['inpost', 'L',  640, 380, 410,  19.00],

    // DPD
    ['dpd', 'XS', 400, 230,  40,  11.99],
    ['dpd', 'S',  640, 380,  80,  16.99],
    ['dpd', 'M',  640, 380, 150,  18.99],
    ['dpd', 'L', 410, 380, 640, 20.99],
];
        foreach ($defaults as $row) {
            $wpdb->insert($table_name, [
                'courier' => $row[0],
                'box_name' => $row[1],
                'length'  => $row[2],
                'width'   => $row[3],
                'height'  => $row[4],
                'price'   => $row[5],
            ], ['%s','%s','%d','%d','%d','%f']);
        }
    }
}