import { __ } from '@wordpress/i18n';
import { useBlockProps, InspectorControls, MediaPlaceholder, MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl, RangeControl, Button, Icon, TextControl, BaseControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { useEffect, useState, useMemo } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';

export default function Edit({ attributes, setAttributes }) {
    const {
        mode,
        postType,
        logoField,
        linkField,
        items,
        perPage,
        autoplay,
        speed,
        gap,
        grayscale,
        opacity,
        infinite
    } = attributes;

    const blockProps = useBlockProps({ className: 'logo-carousel-block-editor' });

    // State for ACF fields
    const [acfFields, setAcfFields] = useState([]);

    // Fetch available post types
    const postTypes = useSelect((select) => {
        const types = select('core').getPostTypes({ per_page: -1 });
        return types ? types
            .filter(t => t.viewable)
            .map(t => ({ label: t.labels.singular_name, value: t.slug })) : [];
    }, []);

    // Fetch ACF fields when postType changes
    useEffect(() => {
        if (mode === 'dynamic' && postType) {
            apiFetch({ path: `/gusb/v1/acf-fields/${postType}` })
                .then(response => {
                    if (response && response.fields) {
                        setAcfFields(response.fields.map(f => ({ label: f.label, value: f.name })));
                    }
                })
                .catch(() => setAcfFields([]));
        }
    }, [postType, mode]);

    // Fetch posts for preview in dynamic mode
    const posts = useSelect((select) => {
        if (mode !== 'dynamic') return [];
        return select('core').getEntityRecords('postType', postType, {
            per_page: perPage,
            status: 'publish',
            _embed: true
        });
    }, [postType, perPage, mode]);

    // Helper to get field value (borrowed logic from comparison table)
    const getFieldValue = (post, fieldName) => {
        if (!post) return '';
        if (fieldName === 'title') return post.title.rendered;
        if (post.acf && post.acf[fieldName]) {
            const val = post.acf[fieldName];
            if (typeof val === 'object' && val.url) return val.url; // ACF Image
            return val;
        }
        return '';
    };

    // Manual Mode Helpers
    const onSelectMedia = (media) => {
        const newItems = media.map(m => ({
            id: m.id,
            url: m.url,
            link: '',
            alt: m.alt || ''
        }));
        setAttributes({ items: [...items, ...newItems] });
    };

    const removeItem = (index) => {
        const newItems = [...items];
        newItems.splice(index, 1);
        setAttributes({ items: newItems });
    };

    const updateItemLink = (index, link) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], link };
        setAttributes({ items: newItems });
    };

    const logoOptions = useMemo(() => {
        const options = [{ label: __('Title (Text Only)', 'generally-useful-site-blocks'), value: 'title' }];
        return [...options, ...acfFields];
    }, [acfFields]);

    return (
        <div {...blockProps}>
            <InspectorControls>
                <PanelBody title={__('Carousel Mode', 'generally-useful-site-blocks')}>
                    <SelectControl
                        label={__('Source Mode', 'generally-useful-site-blocks')}
                        value={mode}
                        options={[
                            { label: __('Dynamic (Posts)', 'generally-useful-site-blocks'), value: 'dynamic' },
                            { label: __('Manual (Upload)', 'generally-useful-site-blocks'), value: 'manual' },
                        ]}
                        onChange={(value) => setAttributes({ mode: value })}
                    />
                </PanelBody>

                {mode === 'dynamic' ? (
                    <PanelBody title={__('Dynamic Source Settings', 'generally-useful-site-blocks')}>
                        <SelectControl
                            label={__('Post Type', 'generally-useful-site-blocks')}
                            value={postType}
                            options={postTypes}
                            onChange={(value) => setAttributes({ postType: value })}
                        />
                        <SelectControl
                            label={__('Logo Field', 'generally-useful-site-blocks')}
                            value={logoField}
                            options={logoOptions}
                            onChange={(value) => setAttributes({ logoField: value })}
                            help={__('The ACF field containing the logo image or URL.', 'generally-useful-site-blocks')}
                        />
                        <SelectControl
                            label={__('Link Field', 'generally-useful-site-blocks')}
                            value={linkField}
                            options={acfFields}
                            onChange={(value) => setAttributes({ linkField: value })}
                            help={__('Optional ACF field for the link (e.g. Website URL).', 'generally-useful-site-blocks')}
                        />
                    </PanelBody>
                ) : (
                    <PanelBody title={__('Manual Content', 'generally-useful-site-blocks')}>
                        <MediaUploadCheck>
                            <MediaUpload
                                onSelect={onSelectMedia}
                                multiple={true}
                                value={items.map(i => i.id)}
                                render={({ open }) => (
                                    <Button variant="secondary" onClick={open} isLarge style={{ width: '100%' }}>
                                        {__('Add Logos', 'generally-useful-site-blocks')}
                                    </Button>
                                )}
                            />
                        </MediaUploadCheck>
                        <div className="manual-items-list" style={{ marginTop: '20px' }}>
                            {items.map((item, index) => (
                                <div key={index} className="manual-item-editor" style={{ marginBottom: '15px', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                                        <img src={item.url} style={{ width: '50px', height: '50px', objectFit: 'contain' }} alt="" />
                                        <Button variant="link" isDestructive onClick={() => removeItem(index)}>
                                            {__('Remove', 'generally-useful-site-blocks')}
                                        </Button>
                                    </div>
                                    <TextControl
                                        label={__('Link URL', 'generally-useful-site-blocks')}
                                        value={item.link}
                                        onChange={(val) => updateItemLink(index, val)}
                                        placeholder="https://..."
                                    />
                                </div>
                            ))}
                        </div>
                    </PanelBody>
                )}

                <PanelBody title={__('Carousel Settings', 'generally-useful-site-blocks')}>
                    <RangeControl
                        label={__('Items Per Page', 'generally-useful-site-blocks')}
                        value={perPage}
                        onChange={(value) => setAttributes({ perPage: value })}
                        min={1}
                        max={10}
                    />
                    <ToggleControl
                        label={__('Autoplay', 'generally-useful-site-blocks')}
                        checked={autoplay}
                        onChange={(value) => setAttributes({ autoplay: value })}
                    />
                    {autoplay && (
                        <RangeControl
                            label={__('Speed (ms)', 'generally-useful-site-blocks')}
                            value={speed}
                            onChange={(value) => setAttributes({ speed: value })}
                            min={500}
                            max={10000}
                            step={500}
                        />
                    )}
                    <RangeControl
                        label={__('Gap (px)', 'generally-useful-site-blocks')}
                        value={gap}
                        onChange={(value) => setAttributes({ gap: value })}
                        min={0}
                        max={100}
                    />
                    <ToggleControl
                        label={__('Infinite Loop', 'generally-useful-site-blocks')}
                        checked={infinite}
                        onChange={(value) => setAttributes({ infinite: value })}
                    />
                    <ToggleControl
                        label={__('Grayscale Filter', 'generally-useful-site-blocks')}
                        checked={grayscale}
                        onChange={(value) => setAttributes({ grayscale: value })}
                    />
                    <RangeControl
                        label={__('Standard Opacity', 'generally-useful-site-blocks')}
                        value={opacity}
                        onChange={(value) => setAttributes({ opacity: value })}
                        min={0}
                        max={1}
                        step={0.1}
                    />
                </PanelBody>
            </InspectorControls>

            <div className="logo-carousel-preview">
                {mode === 'dynamic' ? (
                    <div className="dynamic-preview">
                        <h3>{__('Dynamic Preview', 'generally-useful-site-blocks')}</h3>
                        {!logoField && <p>{__('Please select a Logo Field.', 'generally-useful-site-blocks')}</p>}
                        <div style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', gap: `${gap}px`, padding: '20px' }}>
                            {posts && posts.map(post => {
                                const logoUrl = getFieldValue(post, logoField);
                                return (
                                    <div key={post.id} style={{
                                        flex: '0 0 auto',
                                        width: '100px',
                                        height: '100px',
                                        filter: grayscale ? 'grayscale(100%)' : 'none',
                                        opacity: opacity,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}>
                                        {logoUrl ? (
                                            <img src={logoUrl} style={{ maxWidth: '100%', maxHeight: '100%' }} alt="" />
                                        ) : (
                                            <Icon icon="format-image" />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="manual-preview">
                        <h3>{__('Manual Preview', 'generally-useful-site-blocks')}</h3>
                        {items.length === 0 && (
                            <MediaPlaceholder
                                icon="images-alt2"
                                labels={{ title: __('Logos', 'generally-useful-site-blocks') }}
                                onSelect={onSelectMedia}
                                accept="image/*"
                                multiple={true}
                            />
                        )}
                        <div style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', gap: `${gap}px`, padding: '20px' }}>
                            {items.map((item, index) => (
                                <div key={index} style={{
                                    flex: '0 0 auto',
                                    width: '100px',
                                    height: '100px',
                                    filter: grayscale ? 'grayscale(100%)' : 'none',
                                    opacity: opacity,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <img src={item.url} style={{ maxWidth: '100%', maxHeight: '100%' }} alt="" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
