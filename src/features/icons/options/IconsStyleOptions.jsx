import { TextField } from 'components/Elements/TextField';
import variables from 'config/variables';
import { memo, useState } from 'react';

import { Slider, Switch } from 'components/Form/Settings';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { local as localStorage } from 'utils/storage';

import values from 'utils/data/slider_values.json';

import './iconsStyleOptions.scss';

const ICONS_SECTION = 'modals.main.settings.sections.icons';

const IconsStyleOptions = memo(() => {
    const [labelsVisible, setLabelsVisible] = useState(
        () => localStorage.get('iconLabelVisible') !== 'false',
    );
    const [customLabelColor, setCustomLabelColor] = useState(
        () => localStorage.get('iconLabelColorCustom') === 'true',
    );
    const [labelColor, setLabelColor] = useState(() => {
        const stored = localStorage.get('iconLabelColor') || '#444444';
        return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(stored) ? stored : '#444444';
    });

    const updateLabelColor = (event) => {
        const nextValue = event?.target?.value;
        if (!nextValue) return;
        setLabelColor(nextValue);
        localStorage.set('iconLabelColor', nextValue);
        EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.ICONS);
    };

    return (
        <div className="icons-style-options-wrapper">
            {/* 显示区域尺寸 */}
            <div className="icons-style-section">
                <div className="icons-style-section-title">{variables.getMessage(`${ICONS_SECTION}.style.section_display`)}</div>
                <div className="icons-style-sliders-container">
                    <Slider
                        title={variables.getMessage(`${ICONS_SECTION}.style.width`) || '宽度'}
                        name="iconContainerWidth"
                        min="200"
                        max="1500"
                        step="50"
                        default="700"
                        display="px"
                        marks={values.background}
                        category="icons"
                        liveUpdate={true}
                        autoHideSettings={true}
                        compact={true}
                    />
                    <Slider
                        title={variables.getMessage(`${ICONS_SECTION}.style.height`) || '高度'}
                        name="iconContainerHeight"
                        min="100"
                        max="1000"
                        step="50"
                        default="200"
                        display="px"
                        marks={values.background}
                        category="icons"
                        liveUpdate={true}
                        autoHideSettings={true}
                        compact={true}
                    />
                </div>
            </div>

            {/* 图标样式 */}
            <div className="icons-style-section">
                <div className="icons-style-section-title">{variables.getMessage(`${ICONS_SECTION}.style.section_icon`)}</div>
                <div className="icons-style-sliders-container">
                    <Slider
                        title={variables.getMessage(`${ICONS_SECTION}.style.icon_size`) || '图标大小'}
                        name="iconItemSize"
                        min="40"
                        max="80"
                        step="4"
                        default="56"
                        display="px"
                        marks={values.background}
                        category="icons"
                        liveUpdate={true}
                        autoHideSettings={true}
                        compact={true}
                    />
                    <Slider
                        title={variables.getMessage(`${ICONS_SECTION}.style.grid_gap`) || '图标间距'}
                        name="iconGridGap"
                        min="8"
                        max="32"
                        step="4"
                        default="16"
                        display="px"
                        marks={values.background}
                        category="icons"
                        liveUpdate={true}
                        autoHideSettings={true}
                        compact={true}
                    />
                </div>
            </div>

            {/* 名称文字 */}
            <div className="icons-style-section">
                <div className="icons-style-section-title">{variables.getMessage(`${ICONS_SECTION}.style.section_label`)}</div>
                <div className="icons-style-sliders-container">
                    <Switch
                        name="iconLabelVisible"
                        category="icons"
                        defaultValue={true}
                        text={variables.getMessage(`${ICONS_SECTION}.style.label_visible`) || '显示名称'}
                        onChange={setLabelsVisible}
                    />
                    <Slider
                        title={variables.getMessage(`${ICONS_SECTION}.style.label_scale`) || '文字大小'}
                        name="iconLabelScale"
                        min="70"
                        max="160"
                        step="5"
                        default="100"
                        display="%"
                        category="icons"
                        liveUpdate={true}
                        autoHideSettings={true}
                        compact={true}
                        disabled={!labelsVisible}
                    />
                    <Slider
                        title={variables.getMessage(`${ICONS_SECTION}.style.label_opacity`) || '文字透明度'}
                        name="iconLabelOpacity"
                        min="0"
                        max="100"
                        step="5"
                        default="100"
                        display="%"
                        category="icons"
                        liveUpdate={true}
                        autoHideSettings={true}
                        compact={true}
                        disabled={!labelsVisible}
                    />
                    <Switch
                        name="iconLabelColorCustom"
                        category="icons"
                        defaultValue={false}
                        text={variables.getMessage(`${ICONS_SECTION}.style.label_color`) || '自定义文字颜色'}
                        onChange={setCustomLabelColor}
                        disabled={!labelsVisible}
                    />
                    <div className={`icons-style-color-row ${(!labelsVisible || !customLabelColor) ? 'is-disabled' : ''}`}>
                        <div className="icons-style-color-row-title">{variables.getMessage(`${ICONS_SECTION}.style.label_color_title`)}</div>
                        <TextField
                            type="color"
                            className="icons-style-color-input"
                            value={labelColor}
                            onChange={updateLabelColor}
                            disabled={!labelsVisible || !customLabelColor}
                            aria-label={variables.getMessage(`${ICONS_SECTION}.style.label_color_title`)}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
});

IconsStyleOptions.displayName = 'IconsStyleOptions';

export { IconsStyleOptions as default, IconsStyleOptions };
