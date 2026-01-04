import { useState, useEffect, useCallback } from 'react';
import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { Dropdown } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import variables from 'config/variables';
import { showReminder } from 'utils/reminder';
import { MdRefresh } from 'react-icons/md';
import { getOnlinePreviews } from '../api/onlineBackground';

const OnlineSettings = () => {
    const [provider, setProvider] = useState(localStorage.getItem('backgroundOnlineProvider') || 'bing');
    const [previews, setPreviews] = useState([]);
    const [loading, setLoading] = useState(false);

    const providers = [
        {
            text: 'Bing',
            value: 'bing',
        },
        {
            text: 'Unsplash',
            value: 'unsplash',
        },
        {
            text: '高清风景 (4K Scenery)',
            value: '360',
        },
        {
            text: '国内风景 (Scenery)',
            value: 'domestic',
        },
    ];

    const changeProvider = (value) => {
        setProvider(value);
        localStorage.setItem('backgroundOnlineProvider', value);
        showReminder();
        setPreviews([]);
    };

    const styles = [
        { id: 'scenery', label: '风景', keyword: 'nature', cid: '36', lx: 'fengjing' },
        { id: 'anime', label: '动漫', keyword: 'anime', cid: '26', lx: 'dongman' },
        { id: 'animal', label: '动物', keyword: 'animal', cid: '23', lx: 'dongwu' },
        { id: 'game', label: '游戏', keyword: 'game', cid: '5', lx: 'youxi' },
        { id: 'beauty', label: '美女', keyword: 'beauty', cid: '6', lx: 'meinu' },
        { id: 'car', label: '汽车', keyword: 'car', cid: '12', lx: 'qiche' },
    ];

    // Persist selected style ID
    const [selectedStyle, setSelectedStyle] = useState(localStorage.getItem('backgroundOnlineStyle') || 'scenery');

    const changeStyle = (style) => {
        setSelectedStyle(style.id);
        localStorage.setItem('backgroundOnlineStyle', style.id);

        // Auto-update params based on style and provider
        if (provider === 'unsplash') {
            localStorage.setItem('backgroundUnsplashQuery', style.keyword);
        }
        // For others, we might need to store the cid/lx or just let the API reader use the style ID mapping
        // But onlineBackground.js currently reads specific keys. 
        // Let's update onlineBackground.js later to read 'backgroundOnlineStyle' or map it here.
        // For now, let's map it here to the existing 'query' mechanics where possible 
        // or introduce a new 'params' object.
        // Actually, easiest is to save the specific params too or let onlineBackground read generic style.

        // Let's rely on mapping in onlineBackground.js? 
        // No, onlineBackground.js is provider specific.
        // We will make onlineBackground.js read the style ID if we want cleaner code, 
        // OR we map it to existing storage keys like 'backgroundUnsplashQuery' (done above).
        // For 360/Domestic, we should save a new key 'backgroundOnlineCategory'

        let categoryParam = '';
        if (provider === '360') categoryParam = style.cid;
        if (provider === 'domestic') categoryParam = style.lx;

        localStorage.setItem('backgroundOnlineCategory', categoryParam);

        showReminder();
        setPreviews([]); // Trigger refresh
        // Fetch previews effectively called by useEffect on previews change? 
        // No, need to trigger fetch explicitly or via dependency.
        // Adding selectedStyle to dependency of fetchPreviews
    };

    const fetchPreviews = useCallback(async () => {
        setLoading(true);
        // Clean up previous images immediately to free memory visually
        setPreviews([]);

        try {
            const images = await getOnlinePreviews(provider);
            setPreviews(images || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, [provider, selectedStyle]);

    useEffect(() => {
        fetchPreviews();
        return () => {
            setPreviews([]); // Cleanup on unmount
        };
    }, [fetchPreviews]);

    // Standard Flex Layout 
    // Modal width is now controlled by parent BackgroundOptions.jsx
    return (
        <div style={{ display: 'flex', minHeight: '300px' }}>
            {/* Left Sidebar - Hidden for Bing (No categories) */}
            {provider !== 'bing' && (
                <div style={{
                    width: '120px',
                    borderRight: '1px solid var(--modal-border-color)',
                    marginRight: '20px',
                    paddingRight: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '5px'
                }}>
                    {styles.map(style => (
                        <div
                            key={style.id}
                            className={`settings-sidebar-item ${selectedStyle === style.id ? 'active' : ''}`}
                            style={{
                                padding: '10px',
                                cursor: 'pointer',
                                borderRadius: '8px',
                                background: selectedStyle === style.id
                                    ? 'var(--settings-accent, #0A59F7)'
                                    : 'transparent',
                                color: selectedStyle === style.id ? '#ffffff' : 'inherit',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: selectedStyle === style.id ? 'bold' : 'normal',
                                transition: 'all 0.2s',
                                fontSize: '14px',
                                opacity: selectedStyle === style.id ? 1 : 0.7
                            }}
                            onClick={() => changeStyle(style)}
                            onMouseEnter={(e) => {
                                if (selectedStyle !== style.id) e.currentTarget.style.background = 'var(--settings-surface, rgba(0,0,0,0.05))';
                                e.currentTarget.style.opacity = 1;
                            }}
                            onMouseLeave={(e) => {
                                if (selectedStyle !== style.id) e.currentTarget.style.background = 'transparent';
                                if (selectedStyle !== style.id) e.currentTarget.style.opacity = 0.7;
                            }}
                        >
                            <span>{style.label}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Right Content */}
            <div style={{ flex: 1 }}>
                <Row final={provider === 'bing'}>
                    <Content
                        title={variables.getMessage('modals.main.settings.sections.background.online.provider')}
                        subtitle={variables.getMessage('modals.main.settings.sections.background.online.subtitle')}
                    />
                    <Action>
                        <Dropdown
                            name="backgroundOnlineProvider"
                            value={provider}
                            items={providers}
                            onChange={changeProvider}
                            category="background"
                        />
                    </Action>
                </Row>

                <div className="settings-section" style={{ padding: '0 20px 20px' }}>
                    <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 500 }}>{variables.getMessage('modals.main.settings.sections.background.presets.preview')}</span>
                        <Button
                            type="settings"
                            icon={<MdRefresh className={loading ? 'fa-spin' : ''} />}
                            label={variables.getMessage('modals.main.error_boundary.refresh')}
                            onClick={fetchPreviews}
                            disabled={loading}
                        />
                    </div>

                    <div className="dropzone-content">
                        {loading ? (
                            <div style={{ padding: '20px', textAlign: 'center', opacity: 0.6 }}>Loading...</div>
                        ) : (
                            <div className="images-row">
                                {previews.map((url, index) => (
                                    <div key={index} className="customPreview">
                                        <img
                                            src={url}
                                            className="customPreviewImage"
                                            alt="Preview"
                                            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                                        />
                                    </div>
                                ))}
                                {previews.length === 0 && !loading && (
                                    <div style={{ padding: '20px', textAlign: 'center', opacity: 0.6 }}>No images found</div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OnlineSettings;
