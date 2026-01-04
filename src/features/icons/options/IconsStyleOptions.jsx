import variables from 'config/variables';
import { memo } from 'react';

import { Slider } from 'components/Form/Settings';

import values from 'utils/data/slider_values.json';

import './iconsStyleOptions.scss';

const ICONS_SECTION = 'modals.main.settings.sections.icons';

const IconsStyleOptions = memo(() => {
    return (
        <div className="icons-style-options-wrapper">
            {/* 显示区域尺寸 */}
            <div className="icons-style-section">
                <div className="icons-style-section-title">显示区域</div>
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
                <div className="icons-style-section-title">图标样式</div>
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
        </div>
    );
});

IconsStyleOptions.displayName = 'IconsStyleOptions';

export { IconsStyleOptions as default, IconsStyleOptions };
