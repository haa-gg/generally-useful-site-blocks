<?php
/**
 * Render Logo Carousel Block
 */

$mode = $attributes['mode'] ?? 'dynamic';
$per_page = $attributes['perPage'] ?? 5;
$autoplay = $attributes['autoplay'] ?? true;
$speed = $attributes['speed'] ?? 2000;
$gap = $attributes['gap'] ?? 30;
$grayscale = $attributes['grayscale'] ?? true;
$opacity = $attributes['opacity'] ?? 0.5;
$infinite = $attributes['infinite'] ?? true;

$logos = [];

if ($mode === 'dynamic') {
    $post_type = $attributes['postType'] ?? 'post';
    $logo_field = $attributes['logoField'] ?? '';
    $link_field = $attributes['linkField'] ?? '';

    $query_args = [
        'post_type' => $post_type,
        'posts_per_page' => -1, // Pull all for carousel
        'post_status' => 'publish',
    ];

    $query = new WP_Query($query_args);

    if ($query->have_posts()) {
        while ($query->have_posts()) {
            $query->the_post();
            $post_id = get_the_ID();

            // Get Logo
            $logo_url = '';
            if ($logo_field === 'title') {
                $logo_url = ''; // Text only or fallback
            } else {
                $image_data = get_field($logo_field, $post_id);
                if (!$image_data) {
                    $image_data = get_post_meta($post_id, $logo_field, true);
                }

                if ($image_data) {
                    if (is_numeric($image_data)) {
                        $logo_url = wp_get_attachment_url($image_data);
                    } elseif (is_string($image_data)) {
                        $logo_url = $image_data;
                    } elseif (is_array($image_data) && isset($image_data['url'])) {
                        $logo_url = $image_data['url'];
                    }
                }
            }

            // Get Link
            $link_url = '';
            if ($link_field) {
                $link_url = get_field($link_field, $post_id);
                if (!$link_url) {
                    $link_url = get_post_meta($post_id, $link_field, true);
                }
            }

            if ($logo_url) {
                $logos[] = [
                    'url' => $logo_url,
                    'link' => $link_url,
                    'alt' => get_the_title()
                ];
            }
        }
        wp_reset_postdata();
    }
} else {
    // Manual Mode
    $logos = $attributes['items'] ?? [];
}

if (empty($logos)) {
    return '';
}

// Splide Configuration
$splide_options = wp_json_encode([
    'type' => $infinite ? 'loop' : 'slide',
    'perPage' => $per_page,
    'autoplay' => $autoplay,
    'interval' => $speed,
    'gap' => $gap . 'px',
    'pagination' => false,
    'arrows' => true,
    'breakpoints' => [
        1024 => ['perPage' => 3],
        768 => ['perPage' => 2],
        480 => ['perPage' => 1]
    ]
]);

$wrapper_attributes = get_block_wrapper_attributes([
    'class' => 'gusb-logo-carousel-wrapper'
]);
?>

<div <?php echo $wrapper_attributes; ?>>
    <div class="splide gusb-logo-carousel" data-splide='<?php echo esc_attr($splide_options); ?>'>
        <div class="splide__track">
            <ul class="splide__list">
                <?php foreach ($logos as $logo): ?>
                    <li class="splide__slide">
                        <div class="logo-item <?php echo $grayscale ? 'is-grayscale' : ''; ?>"
                            style="--logo-opacity: <?php echo esc_attr($opacity); ?>;">
                            <?php if (!empty($logo['link'])): ?>
                                <a href="<?php echo esc_url($logo['link']); ?>" target="_blank" rel="noopener noreferrer"
                                    style="display: block; width: 100%; position: relative; z-index: 5;">
                                <?php endif; ?>

                                <img src="<?php echo esc_url($logo['url']); ?>"
                                    alt="<?php echo esc_attr($logo['alt'] ?? ''); ?>"
                                    style="display: block; margin: 0 auto; max-width: 100%; height: auto;">

                                <?php if (!empty($logo['link'])): ?>
                                </a>
                            <?php endif; ?>
                        </div>
                    </li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
</div>