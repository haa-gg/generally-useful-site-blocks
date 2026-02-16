import { __ } from '@wordpress/i18n';
import { useSelect } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';
import { useEffect, useState, useMemo } from '@wordpress/element';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import { PanelBody, SelectControl, TextControl, Button, Icon, ToggleControl, RangeControl } from '@wordpress/components';

export default function Edit({ attributes, setAttributes }) {
    const { postType, columns, orderBy, order, useDefaultStyles } = attributes;
    const blockProps = useBlockProps({
        className: `company-listings-block-editor ${useDefaultStyles ? 'has-default-styles' : ''}`
    });

    // Fetch available public post types
    const postTypes = useSelect((select) => {
        const types = select('core').getPostTypes({ per_page: -1 });
        return types ? types.filter(type => type.viewable).map(type => ({ label: type.name, value: type.slug })) : [];
    }, []);

    // Fetch posts based on selected post type
    const posts = useSelect((select) => {
        return select('core').getEntityRecords('postType', postType, {
            per_page: -1,
            status: 'publish',
            _embed: true,
            orderby: orderBy,
            order: order
        });
    }, [postType, orderBy, order]);

    const [hasData, setHasData] = useState(false);

    useEffect(() => {
        if (posts && posts.length > 0) {
            setHasData(true);
        }
    }, [posts]);

    const [acfFields, setAcfFields] = useState([]);

    // Fetch ACF fields when post type changes
    useEffect(() => {
        if (!postType) return;

        // Fetch ACF fields from our custom endpoint
        apiFetch({ path: `/gusb/v1/acf-fields/${postType}` })
            .then(response => {
                console.log('ACF Fields Response:', response);

                if (response.debug) {
                    console.log('Debug Info:', response.debug);
                }

                const fields = response.fields || response;

                if (fields && Array.isArray(fields)) {
                    const fieldsList = fields.map(field => ({
                        label: field.label || field.name,
                        value: field.name
                    }));
                    setAcfFields(fieldsList);
                }
            })
            .catch(err => {
                console.log('Error fetching ACF fields:', err);
                setAcfFields([]);
            });
    }, [postType]);

    // Compute available fields from ACF field groups
    const availableFields = useMemo(() => {
        const fields = [{ label: __('Title', 'generally-useful-site-blocks'), value: 'title' }];

        // Add ACF fields from API
        if (acfFields.length > 0) {
            acfFields.forEach(field => {
                if (!fields.find(f => f.value === field.value)) {
                    fields.push(field);
                }
            });
        }

        // Fallback: also check posts for any acf data (in case REST API works)
        if (posts && posts.length > 0) {
            const fieldSet = new Set();
            posts.forEach(post => {
                if (post.acf) {
                    Object.keys(post.acf).forEach(key => {
                        fieldSet.add(key);
                    });
                }
            });

            fieldSet.forEach(key => {
                // Only add if not already present
                if (!fields.find(f => f.value === key)) {
                    const label = key.charAt(0).toUpperCase() + key.slice(1);
                    fields.push({ label: label, value: key });
                }
            });
        }

        return fields;
    }, [acfFields, posts]);

    // Helper to update a specific column
    const updateColumn = (index, key, value) => {
        const newColumns = [...columns];
        newColumns[index][key] = value;
        setAttributes({ columns: newColumns });
    };

    // Helper to add a new column
    const addColumn = () => {
        setAttributes({
            columns: [...columns, { header: 'New Column', field: '', imageField: '', overrideImageSize: false, imageWidth: 40, type: 'text' }]
        });
    };

    // Helper to remove a column
    const removeColumn = (index) => {
        const newColumns = [...columns];
        newColumns.splice(index, 1);
        setAttributes({ columns: newColumns });
    };

    const getFieldValue = (post, fieldKey) => {
        if (fieldKey === 'title') return post.title.rendered;
        if (post.acf && post.acf[fieldKey]) return post.acf[fieldKey];
        // Fallback for standard WP fields if needed, or other meta
        return '';
    };

    return (
        <div {...blockProps}>
            <InspectorControls>
                <PanelBody title={__('Data Settings', 'generally-useful-site-blocks')}>
                    <SelectControl
                        label={__('Post Type', 'generally-useful-site-blocks')}
                        value={postType}
                        options={postTypes}
                        onChange={(value) => setAttributes({ postType: value })}
                    />
                    <SelectControl
                        label={__('Order By', 'generally-useful-site-blocks')}
                        value={orderBy}
                        options={[
                            { label: __('Date', 'generally-useful-site-blocks'), value: 'date' },
                            { label: __('Title', 'generally-useful-site-blocks'), value: 'title' },
                            { label: __('Random', 'generally-useful-site-blocks'), value: 'rand' },
                        ]}
                        onChange={(value) => setAttributes({ orderBy: value })}
                    />
                    <SelectControl
                        label={__('Order', 'generally-useful-site-blocks')}
                        value={order}
                        options={[
                            { label: __('Ascending', 'generally-useful-site-blocks'), value: 'asc' },
                            { label: __('Descending', 'generally-useful-site-blocks'), value: 'desc' },
                        ]}
                        onChange={(value) => setAttributes({ order: value })}
                    />
                    <ToggleControl
                        label={__('Use Default Styles', 'generally-useful-site-blocks')}
                        checked={useDefaultStyles}
                        onChange={(value) => setAttributes({ useDefaultStyles: value })}
                        help={__('Disable this to style the table yourself in your theme.', 'generally-useful-site-blocks')}
                    />
                </PanelBody>
                <PanelBody title={__('Column Settings', 'generally-useful-site-blocks')}>
                    {columns.map((col, index) => (
                        <div key={index} style={{ marginBottom: '15px', borderBottom: '1px solid #ddd', paddingBottom: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                                <strong>{__('Column', 'generally-useful-site-blocks')} {index + 1}</strong>
                                <Button
                                    isDestructive
                                    isSmall
                                    variant="link"
                                    onClick={() => removeColumn(index)}
                                >
                                    {__('Remove', 'generally-useful-site-blocks')}
                                </Button>
                            </div>
                            <TextControl
                                label={__('Header Label', 'generally-useful-site-blocks')}
                                value={col.header}
                                onChange={(value) => updateColumn(index, 'header', value)}
                            />
                            <SelectControl
                                label={__('Field Key', 'generally-useful-site-blocks')}
                                value={col.field}
                                options={availableFields}
                                onChange={(value) => {
                                    const newColumns = [...columns];
                                    newColumns[index]['field'] = value;

                                    // Auto-populate header if a match is found
                                    const selectedOption = availableFields.find(opt => opt.value === value);
                                    if (selectedOption) {
                                        newColumns[index]['header'] = selectedOption.label;
                                    }

                                    setAttributes({ columns: newColumns });
                                }}
                                help={__('Select the primary text field.', 'generally-useful-site-blocks')}
                            />
                            <SelectControl
                                label={__('Optional Image Field', 'generally-useful-site-blocks')}
                                value={col.imageField || ''}
                                options={[{ label: __('None', 'generally-useful-site-blocks'), value: '' }, ...availableFields]}
                                onChange={(value) => updateColumn(index, 'imageField', value)}
                                help={__('Select an image field to display alongside text.', 'generally-useful-site-blocks')}
                            />
                            {col.imageField && (
                                <>
                                    <ToggleControl
                                        label={__('Custom Image Size', 'generally-useful-site-blocks')}
                                        checked={col.overrideImageSize}
                                        onChange={(value) => updateColumn(index, 'overrideImageSize', value)}
                                    />
                                    {col.overrideImageSize && (
                                        <RangeControl
                                            label={__('Image Width (px)', 'generally-useful-site-blocks')}
                                            value={col.imageWidth || 40}
                                            onChange={(value) => updateColumn(index, 'imageWidth', value)}
                                            min={10}
                                            max={1120}
                                        />
                                    )}
                                </>
                            )}
                        </div>
                    ))}
                    <Button variant="secondary" onClick={addColumn} style={{ width: '100%' }}>
                        {__('Add Column', 'generally-useful-site-blocks')}
                    </Button>
                </PanelBody>
            </InspectorControls>

            {!posts ? (
                <p>{__('Loading...', 'generally-useful-site-blocks')}</p>
            ) : (
                <table className="rec-table">
                    <thead>
                        <tr>
                            {columns.map((col, index) => (
                                <th key={index}>{col.header}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {posts.length === 0 ? (
                            <tr><td colSpan={columns.length}>{__('No posts found.', 'generally-useful-site-blocks')}</td></tr>
                        ) : (
                            posts.map((post) => (
                                <tr key={post.id}>
                                    {columns.map((col, index) => (
                                        <td key={index} data-label={col.header}>
                                            <div className="column-content-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {col.imageField && (
                                                    <div className="column-image">
                                                        {getFieldValue(post, col.imageField) ? (
                                                            typeof getFieldValue(post, col.imageField) === 'string' ? (
                                                                <img
                                                                    src={getFieldValue(post, col.imageField)}
                                                                    alt=""
                                                                    style={{
                                                                        width: col.overrideImageSize ? `${col.imageWidth}px` : '40px',
                                                                        maxWidth: '100%',
                                                                        height: 'auto'
                                                                    }}
                                                                />
                                                            ) : (
                                                                <Icon icon="format-image" />
                                                            )
                                                        ) : null}
                                                    </div>
                                                )}
                                                <div className="column-text">
                                                    {col.field === 'title' ? (
                                                        <strong>{getFieldValue(post, col.field)}</strong>
                                                    ) : (
                                                        getFieldValue(post, col.field)
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            )}
        </div>
    );
}
