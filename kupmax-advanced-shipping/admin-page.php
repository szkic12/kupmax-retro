<?php
if ( ! defined( 'ABSPATH' ) ) exit;

add_action( 'admin_menu', static function () {
    add_submenu_page(
        'woocommerce',
        __( 'Konfiguracja Paczek', 'kupmax' ),
        __( 'Konfiguracja Paczek', 'kupmax' ),
        'manage_woocommerce',
        'kupmax-boxes',
        'kas_admin_page'
    );
} );

function kas_admin_page() {
    global $wpdb;
    $table = $wpdb->prefix . 'kupmax_boxes';

    /* --- obsługa CRUD --- */
    if ( isset( $_POST['kas_nonce'] ) && wp_verify_nonce( $_POST['kas_nonce'], 'kas_save' ) ) {
        $data = [
            'name'       => sanitize_text_field( $_POST['name'] ),
            'courier'    => sanitize_text_field( $_POST['courier'] ),
            'length'     => absint( $_POST['length'] ),
            'width'      => absint( $_POST['width'] ),
            'height'     => absint( $_POST['height'] ),
            'weight_max' => floatval( $_POST['weight_max'] ),
            'price'      => floatval( $_POST['price'] ),
        ];
        if ( empty( $_POST['id'] ) ) {
            $wpdb->insert( $table, $data );
            echo '<div class="notice notice-success"><p>Dodano pudełko.</p></div>';
        } else {
            $wpdb->update( $table, $data, [ 'id' => absint( $_POST['id'] ) ] );
            echo '<div class="notice notice-success"><p>Zaktualizowano pudełko.</p></div>';
        }
        delete_transient( 'kas_boxes' ); // Invalidacja cache
    }
    if ( isset( $_GET['delete'] ) && wp_verify_nonce( $_GET['_wpnonce'], 'kas_delete' ) ) {
        $wpdb->delete( $table, [ 'id' => absint( $_GET['delete'] ) ] );
        echo '<div class="notice notice-success"><p>Usunięto pudełko.</p></div>';
        delete_transient( 'kas_boxes' ); // Invalidacja cache
    }

    /* --- formularz --- */
    $edit = null;
    if ( isset( $_GET['edit'] ) ) {
        $edit = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM $table WHERE id = %d", $_GET['edit'] ) );
    }
    ?>
    <div class="wrap">
        <h1><?php _e( 'Konfiguracja Paczek', 'kupmax' ); ?></h1>

        <form method="post">
            <?php wp_nonce_field( 'kas_save', 'kas_nonce' ); ?>
            <input type="hidden" name="id" value="<?php echo $edit ? $edit->id : ''; ?>">

            <table class="form-table">
                <tr><th><label><?php _e( 'Nazwa', 'kupmax' ); ?></label></th>
                    <td><input name="name" type="text" required value="<?php echo $edit ? esc_attr( $edit->name ) : ''; ?>"></td></tr>

                <tr><th><label><?php _e( 'Przewoźnik', 'kupmax' ); ?></label></th>
                    <td><input name="courier" type="text" required value="<?php echo $edit ? esc_attr( $edit->courier ) : ''; ?>"></td></tr>

                <tr><th><label><?php _e( 'Długość (mm)', 'kupmax' ); ?></label></th>
                    <td><input name="length" type="number" min="1" required value="<?php echo $edit ? $edit->length : ''; ?>"></td></tr>

                <tr><th><label><?php _e( 'Szerokość (mm)', 'kupmax' ); ?></label></th>
                    <td><input name="width" type="number" min="1" required value="<?php echo $edit ? $edit->width : ''; ?>"></td></tr>

                <tr><th><label><?php _e( 'Wysokość (mm)', 'kupmax' ); ?></label></th>
                    <td><input name="height" type="number" min="1" required value="<?php echo $edit ? $edit->height : ''; ?>"></td></tr>

                <tr><th><label><?php _e( 'Maks. waga (kg)', 'kupmax' ); ?></label></th>
                    <td><input name="weight_max" type="number" step="0.01" min="0" required value="<?php echo $edit ? $edit->weight_max : ''; ?>"></td></tr>

                <tr><th><label><?php _e( 'Cena (PLN)', 'kupmax' ); ?></label></th>
                    <td><input name="price" type="number" step="0.01" min="0" required value="<?php echo $edit ? $edit->price : ''; ?>"></td></tr>
            </table>
            <?php submit_button( $edit ? __( 'Zapisz zmiany', 'kupmax' ) : __( 'Dodaj pudełko', 'kupmax' ) ); ?>
        </form>

        <h2><?php _e( 'Lista pudełek', 'kupmax' ); ?></h2>
        <table class="widefat fixed striped">
            <thead><tr>
                <th>Nazwa</th><th>Przewoźnik</th><th>Wymiary (mm)</th><th>Waga max (kg)</th><th>Cena (PLN)</th><th>Akcje</th>
            </tr></thead>
            <tbody>
            <?php foreach ( $wpdb->get_results( "SELECT * FROM $table ORDER BY courier, price" ) as $box ) : ?>
                <tr>
                    <td><?php echo esc_html( $box->name ); ?></td>
                    <td><?php echo esc_html( $box->courier ); ?></td>
                    <td><?php echo "{$box->length} × {$box->width} × {$box->height}"; ?></td>
                    <td><?php echo $box->weight_max; ?></td>
                    <td><?php echo number_format_i18n( $box->price, 2 ); ?></td>
                    <td>
                        <a href="<?php echo add_query_arg( [ 'edit' => $box->id ] ); ?>">Edytuj</a> |
                        <a href="<?php echo wp_nonce_url( add_query_arg( [ 'delete' => $box->id ] ), 'kas_delete' ); ?>"
                           onclick="return confirm('Na pewno?');">Usuń</a>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>
    <?php
}