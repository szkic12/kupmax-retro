<?php
if ( ! defined( 'ABSPATH' ) ) exit;

class WC_KupMax_Advanced extends WC_Shipping_Method {

    public function __construct( $instance_id = 0 ) {
        parent::__construct( $instance_id );
        $this->id                 = 'kupmax_advanced';
        $this->method_title       = __( 'KupMax Box Shipping', 'kupmax' );
        $this->method_description = __( 'Wybierz karton i firmę kurierską', 'kupmax' );
        $this->supports           = [ 'shipping-zones' ];
    }

    private function get_boxes() {
        $cached = get_transient( 'kas_boxes' );
        if ( $cached !== false ) {
            foreach ( $cached as $box ) {
                if ( ! isset( $box->vol ) ) {
                    $box->vol = $box->length * $box->width * $box->height;
                }
            }
            return $cached;
        }

        global $wpdb;
        $boxes = $wpdb->get_results(
            "SELECT * FROM {$wpdb->prefix}kupmax_boxes ORDER BY courier, price ASC"
        );
        foreach ( $boxes as $box ) {
            $box->vol = $box->length * $box->width * $box->height;
        }
        set_transient( 'kas_boxes', $boxes, 12 * HOUR_IN_SECONDS );
        return $boxes;
    }

    public function calculate_shipping( $package = [] ) {
        $items = [];

        foreach ( $package['contents'] as $item ) {
            $product = $item['data'];
            $qty     = $item['quantity'];

            $length = (float) $product->get_length();
            $width  = (float) $product->get_width();
            $height = (float) $product->get_height();
            $weight = (float) $product->get_weight();

            if ( $length <= 0 ) $length = 10;
            if ( $width  <= 0 ) $width  = 10;
            if ( $height <= 0 ) $height = 10;
            if ( $weight <= 0 ) $weight = 0.1;

            $items[] = [
                'l' => max( 1, $length * 10 ),
                'w' => max( 1, $width  * 10 ),
                'h' => max( 1, $height * 10 ) * $qty,
                'g' => max( 0.01, $weight ) * $qty,
            ];
        }

        if ( empty( $items ) ) return;

        $boxes = $this->get_boxes();

        $grouped = [];
        foreach ( $boxes as $box ) {
            $grouped[ $box->courier ][] = $box;
        }

        foreach ( $grouped as $courier => $c_boxes ) {
            usort( $c_boxes, fn( $a, $b ) => $a->price <=> $b->price );

            $bins = $this->ffd_pack( $items, $c_boxes );

            $placed_count = 0;
            foreach ( $bins as $bin ) {
                $placed_count += count( $bin['items'] );
            }

            if ( $placed_count < count( $items ) ) continue;

            $total_cost = array_sum( array_column( $bins, 'cost' ) );

            $label = $courier . ' – ' . number_format( $total_cost, 2, ',', ' ' ) . ' zł';
            if ( count( $bins ) > 1 ) {
                $label .= ' (' . count( $bins ) . ' paczki)';
            }

            $this->add_rate( [
                'id'    => $this->id . '_' . $courier,
                'label' => $label,
                'cost'  => $total_cost,
            ] );
        }
    }

    private static function rotations( $i ) {
        $d = [ $i['l'], $i['w'], $i['h'] ];
        return [
            [ 'l' => $d[0], 'w' => $d[1], 'h' => $d[2] ],
            [ 'l' => $d[0], 'w' => $d[2], 'h' => $d[1] ],
            [ 'l' => $d[1], 'w' => $d[0], 'h' => $d[2] ],
            [ 'l' => $d[1], 'w' => $d[2], 'h' => $d[0] ],
            [ 'l' => $d[2], 'w' => $d[0], 'h' => $d[1] ],
            [ 'l' => $d[2], 'w' => $d[1], 'h' => $d[0] ],
        ];
    }

    private function ffd_pack( $items, $boxes ) {
        usort( $items, fn( $a, $b ) =>
            ( $b['l'] * $b['w'] * $b['h'] ) <=> ( $a['l'] * $a['w'] * $a['h'] )
        );

        $bins = [];
        foreach ( $items as $it ) {
            $placed = false;
            foreach ( $bins as &$bin ) {
                $item_vol = $it['l'] * $it['w'] * $it['h'];
                if ( $bin['vol'] + $item_vol > $bin['box_vol'] ) continue;
                if ( $bin['weight'] + $it['g'] > $bin['box']->weight_max ) continue;

                foreach ( self::rotations( $it ) as $r ) {
                    if ( $r['l'] <= $bin['box']->length &&
                         $r['w'] <= $bin['box']->width  &&
                         $r['h'] <= $bin['box']->height ) {
                        $bin['items'][] = $it;
                        $bin['weight'] += $it['g'];
                        $bin['vol']    += $item_vol;
                        $placed = true;
                        break;
                    }
                }
                if ( $placed ) break;
            }

            if ( ! $placed ) {
                foreach ( $boxes as $box ) {
                    $item_vol = $it['l'] * $it['w'] * $it['h'];
                    foreach ( self::rotations( $it ) as $r ) {
                        if ( $r['l'] <= $box->length &&
                             $r['w'] <= $box->width  &&
                             $r['h'] <= $box->height &&
                             $it['g'] <= $box->weight_max &&
                             $item_vol <= $box->vol ) {
                            $bins[] = [
                                'box'     => $box,
                                'items'   => [ $it ],
                                'weight'  => $it['g'],
                                'vol'     => $item_vol,
                                'box_vol' => $box->vol,
                                'cost'    => $box->price,
                            ];
                            $placed = true;
                            break 2;
                        }
                    }
                }
            }
        }
        return $bins;
    }
}