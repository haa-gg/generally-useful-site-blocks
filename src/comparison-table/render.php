<?php

$post_type = $attributes['postType'] ?? 'post';
$order_by = $attributes['orderBy'] ?? 'date';
$order = $attributes['order'] ?? 'desc';
$columns = $attributes['columns'] ?? [];
$use_default_styles = $attributes['useDefaultStyles'] ?? true;

if (empty($columns)) {
    // Default columns if none set
    $columns = [
        ['header' => 'Title', 'field' => 'title', 'type' => 'text']
    ];
}

$query_args = [
    'post_type' => $post_type,
    'posts_per_page' => -1,
    'post_status' => 'publish',
    'orderby' => $order_by,
    'order' => $order,
];

$query = new WP_Query($query_args);

if (!$query->have_posts()) {
    echo '<p>No posts found.</p>';
    return;
}

$classes = 'rec-table' . ($use_default_styles ? ' has-default-styles' : '');

echo ' <table ' . get_block_wrapper_attributes(['class' => $classes]) . '>
    <thead>
        <tr>';
foreach ($columns as $col) {
    echo '<th>' . esc_html($col['header']) . '</th>';
}
echo '  </tr>
    </thead>
    <tbody> ';

while ($query->have_posts()) {
    $query->the_post();
    $post_id = get_the_ID();

    echo '<tr>';

    foreach ($columns as $col) {
        $field_key = $col['field'];
        $image_field_key = $col['imageField'] ?? '';
        $value = '';
        $image_html = '';

        if ($field_key === 'title') {
            $value = get_the_title();
        } else {
            // Try ACF first, then standard meta
            $value = get_field($field_key, $post_id);
            if (!$value) {
                $value = get_post_meta($post_id, $field_key, true);
            }
        }

        // Basic formatting for text value
        if (is_array($value) || is_object($value)) {
            $value = (array) $value;
            $value = array_map(function ($item) {
                if (is_array($item) || is_object($item)) {
                    return json_encode($item);
                }
                return $item;
            }, $value);
            $value = implode(', ', $value);
        }

        // Handle image if field is set
        if (!empty($image_field_key)) {
            $image_data = get_field($image_field_key, $post_id);
            if (!$image_data) {
                $image_data = get_post_meta($post_id, $image_field_key, true);
            }

            if ($image_data) {
                $override_size = $col['overrideImageSize'] ?? false;
                $width = $col['imageWidth'] ?? 40;
                $img_style = $override_size ? 'style="width:' . esc_attr($width) . 'px; max-width:100%; height:auto;"' : '';
                $img_class = 'column-logo' . ($override_size ? ' has-custom-width' : '');

                if (is_numeric($image_data)) {
                    // It's an ID
                    $image_html = wp_get_attachment_image($image_data, 'thumbnail', false, [
                        'class' => $img_class,
                        'style' => $override_size ? 'width:' . $width . 'px; max-width:100%; height:auto;' : ''
                    ]);
                } elseif (is_string($image_data)) {
                    // It's a URL
                    $image_html = '<img src="' . esc_url($image_data) . '" class="' . esc_attr($img_class) . '" ' . $img_style . ' alt="">';
                } elseif (is_array($image_data) && isset($image_data['url'])) {
                    // It's an ACF image array
                    $image_html = '<img src="' . esc_url($image_data['url']) . '" class="' . esc_attr($img_class) . '" ' . $img_style . ' alt="">';
                }
            }
        }

        echo '<td data-label="' . esc_attr($col['header']) . '">';
        echo '<div class="column-content-wrapper">';

        if (!empty($image_html)) {
            echo '<div class="column-image">' . $image_html . '</div>';
        }

        echo '<div class="column-text">';
        if ($field_key === 'title') {
            echo '<strong>' . esc_html($value) . '</strong>';
        } else {
            echo wp_kses_post($value);
        }
        echo '</div>'; // .column-text

        echo '</div>'; // .column-content-wrapper
        echo '</td>';
    }

    echo '</tr>';
}

echo '</tbody> </table>';

wp_reset_postdata();
