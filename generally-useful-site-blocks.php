<?php
/**
 * Plugin Name: Generally Useful Site Blocks
 * Description: A collection of custom blocks for the site.
 * Version: 1.0.0
 * Author: Glendon Gengel
 */

if (!defined('ABSPATH')) {
    exit;
}

function generally_useful_site_blocks_init()
{
    register_block_type(__DIR__ . '/src/comparison-table');
    register_block_type(__DIR__ . '/src/logo-carousel');
}
add_action('init', 'generally_useful_site_blocks_init');

// Enqueue external assets for Logo Carousel
function generally_useful_site_blocks_enqueue_assets()
{
    // Only load Splide if the block is present? 
    // For now, let's just register them for use.
    wp_register_style('splide-css', 'https://cdn.jsdelivr.net/npm/@splidejs/splide@4.1.4/dist/css/splide.min.css', array(), '4.1.4');
    wp_register_script('splide-js', 'https://cdn.jsdelivr.net/npm/@splidejs/splide@4.1.4/dist/js/splide.min.js', array(), '4.1.4', true);

    // We can also just enqueue them globally for simplicity in this demo, 
    // or use the block's "style" and "viewScript" dependencies if we were localizing.
    // However, blocks registered via block.json will handle their own scripts.
    // Let's force them for the logo carousel.
}
add_action('wp_enqueue_scripts', 'generally_useful_site_blocks_enqueue_assets');

// Ensure Splide is loaded when our block is rendered
add_filter('render_block_gusb/logo-carousel', function ($block_content, $block) {
    wp_enqueue_style('splide-css');
    wp_enqueue_script('splide-js');
    return $block_content;
}, 10, 2);

// Register REST API endpoint to get ACF fields
function generally_useful_site_blocks_register_rest_routes()
{
    register_rest_route('gusb/v1', '/acf-fields/(?P<post_type>[a-zA-Z0-9_-]+)', array(
        'methods' => 'GET',
        'callback' => 'generally_useful_site_blocks_get_acf_fields',
        'permission_callback' => function () {
            return current_user_can('edit_posts');
        },
    ));
}
add_action('rest_api_init', 'generally_useful_site_blocks_register_rest_routes');

function generally_useful_site_blocks_get_acf_fields($request)
{
    $post_type = $request['post_type'];
    $fields = array();
    $debug = array();

    $debug[] = 'Fetching ACF fields for post type: ' . $post_type;

    // Check if ACF is active
    if (!function_exists('acf_get_field_groups')) {
        $debug[] = 'ACF is not active';
        return new WP_Error('acf_not_active', 'ACF is not active', array('status' => 404));
    }

    // Get all field groups
    $field_groups = acf_get_field_groups();
    $debug[] = 'Found ' . count($field_groups) . ' field groups total';

    // Return ALL fields from ALL groups (regardless of location rules)
    // This is more flexible and works even if fields are assigned to blocks
    foreach ($field_groups as $group) {
        $debug[] = 'Processing group: ' . $group['title'];

        $group_fields = acf_get_fields($group['key']);
        if ($group_fields) {
            $debug[] = 'Found ' . count($group_fields) . ' fields in group';
            foreach ($group_fields as $field) {
                $fields[] = array(
                    'name' => $field['name'],
                    'label' => $field['label'],
                    'type' => $field['type'],
                );
            }
        }
    }

    $debug[] = 'Returning ' . count($fields) . ' fields total';

    return rest_ensure_response(array(
        'fields' => $fields,
        'debug' => $debug
    ));
}
