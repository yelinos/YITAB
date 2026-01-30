import { useState, useEffect, useCallback } from 'react';
import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { Dropdown } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import variables from 'config/variables';
import { showReminder } from 'utils/reminder';
import { MdRefresh } from 'react-icons/md';
import { getOnlinePreviews } from '../api/onlineBackground';
import {
    ONLINE_BACKGROUND_STYLE_CATALOG,
    ONLINE_BACKGROUND_MIN_RESOLUTION_OPTIONS,
    getStoredOnlineBackgroundStyleId,
    getStoredOnlineBackgroundMinimumResolution,
} from '../api/onlineBackgroundCategoryCatalog';

const OnlineSettings = () => {
    const [provider, setProvider] = useState(localStorage.getItem('backgroundOnlineProvider') || 'bing');
    const [previews, setPreviews] = useState([]);
    const [loading, setLoading] = useState(false);
    const [minimumResolution, setMinimumResolution] = useState(
        String(getStoredOnlineBackgroundMinimumResolution()),
    );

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

    const styleOptions = ONLINE_BACKGROUND_STYLE_CATALOG.map((style) => ({
        ...style,
        label: variables.getMessage(style.labelKey) || style.fallbackLabel,
    }));

    const minResolutionItems = ONLINE_BACKGROUND_MIN_RESOLUTION_OPTIONS.map((option) => ({
        text: variables.getMessage(option.labelKey) || option.fallbackLabel,
        value: option.value,
    }));

    const [selectedStyle, setSelectedStyle] = useState(getStoredOnlineBackgroundStyleId());

    const changeStyle = (style) => {
        setSelectedStyle(style.id);
        localStorage.setItem('backgroundOnlineStyle', style.id);
        showReminder();
        setPreviews([]);
    };

    const changeMinimumResolution = (value) => {
        setMinimumResolution(value);
        showReminder();
        setPreviews([]);
    };

    const fetchPreviews = useCallback(async () => {
        setLoading(true);
        // Clean up previous images immediately to free memory visually
        setPreviews([]);

        try {
            const images = await getOnlinePreviews(provider, selectedStyle, Number(minimumResolution));
            setPreviews(images || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, [provider, selectedStyle, minimumResolution]);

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
            <div style={{
                width: '120px',
                borderRight: '1px solid var(--modal-border-color)',
                marginRight: '20px',
                paddingRight: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
            }}>
                {styleOptions.map(style => (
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

            {/* Right Content */}
            <div style={{ flex: 1 }}>
                <Row>
                    <Content
                        title={variables.getMessage('modals.main.settings.sections.background.online.provider')}
                        subtitle={variables.getMessage('modals.main.settings.sections.background.online.subtitle')}
                    />
                    <Action>
                        <Dropdown
                            name="backgroundOnlineProvider"
                            defaultValue={provider}
                            items={providers}
                            onChange={changeProvider}
                            category="background"
                        />
                    </Action>
                </Row>
                <Row final={true}>
                    <Content
                        title={variables.getMessage(
                            'modals.main.settings.sections.background.online.min_resolution.title',
                        )}
                        subtitle={variables.getMessage(
                            'modals.main.settings.sections.background.online.min_resolution.subtitle',
                        )}
                    />
                    <Action>
                        <Dropdown
                            name="backgroundOnlineMinResolution"
                            defaultValue={minimumResolution}
                            items={minResolutionItems}
                            onChange={changeMinimumResolution}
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
