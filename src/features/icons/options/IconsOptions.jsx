import variables from 'config/variables';

import { Header, Row, Content, Action } from 'components/Layout/Settings';
import { Slider, Switch } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';

const ICONS_SECTION = 'modals.main.settings.sections.icons';

const startPositionEdit = () => {
    localStorage.setItem('iconPositionEditing', 'true');
    EventBus.emitBuffered('refresh', 'icons');
    EventBus.emit('icon-position-edit');
};

const resetPositionToDefault = () => {
    localStorage.removeItem('iconPositionCustom');
    localStorage.setItem('iconSize', '100');
    EventBus.emitBuffered('refresh', 'icons');
};

const IconsPositionOptions = ({ final = false }) => (
    <Row final={final}>
        <Content
            title={variables.getMessage(`${ICONS_SECTION}.position_title`) || '图标位置'}
            subtitle={
                variables.getMessage(`${ICONS_SECTION}.position_subtitle`) ||
                '调整图标区域的位置和大小'
            }
        />
        <Action>
            <Button
                type="settings"
                label={variables.getMessage(`${ICONS_SECTION}.position_action`) || '设置位置'}
                onClick={startPositionEdit}
            />
            <Button
                type="secondary"
                label={variables.getMessage(`${ICONS_SECTION}.position_reset`) || '重置'}
                onClick={resetPositionToDefault}
            />
        </Action>
    </Row>
);

const IconsSizeOptions = ({ final = false }) => (
    <Row final={final}>
        <Content
            title={variables.getMessage(`${ICONS_SECTION}.size`) || '图标大小'}
            subtitle={
                variables.getMessage(`${ICONS_SECTION}.size_subtitle`) ||
                '调整图标区域的整体大小'
            }
        />
        <Action>
            <Slider
                name="iconSize"
                min="50"
                max="200"
                step="5"
                default="100"
                category="icons"
            />
        </Action>
    </Row>
);

const IconsVisibilityOptions = ({ final = true }) => (
    <Row final={final}>
        <Content
            title={variables.getMessage(`${ICONS_SECTION}.visibility`) || '显示图标'}
            subtitle={
                variables.getMessage(`${ICONS_SECTION}.visibility_subtitle`) ||
                '控制书签图标是否在主页面显示'
            }
        />
        <Action>
            <Switch name="iconBookmarks" category="widgets" />
        </Action>
    </Row>
);

const IconsStyleEntry = ({ onOpenIconsStyle = () => { }, final = false }) => (
    <Row final={final}>
        <Content
            title={variables.getMessage(`${ICONS_SECTION}.style_title`) || '图标样式'}
            subtitle={
                variables.getMessage(`${ICONS_SECTION}.style_subtitle`) ||
                '调整图标的外观、透明度和模糊效果'
            }
        />
        <Action>
            <Button
                type="settings"
                label={variables.getMessage(`${ICONS_SECTION}.style_action`) || '打开'}
                onClick={onOpenIconsStyle}
            />
        </Action>
    </Row>
);

const IconsOptions = ({
    showHeader = true,
    hideTitle = false,
    onOpenIconsStyle = () => { },
}) => {
    return (
        <>
            {showHeader ? (
                <Header
                    title={variables.getMessage(`${ICONS_SECTION}.title`) || '图标'}
                    hideTitle={hideTitle}
                />
            ) : null}
            <IconsVisibilityOptions final={false} />
            <IconsStyleEntry onOpenIconsStyle={onOpenIconsStyle} />
            <IconsPositionOptions />
            <IconsSizeOptions final={true} />
        </>
    );
};

export {
    IconsOptions as default,
    IconsOptions,
    IconsPositionOptions,
    IconsSizeOptions,
    IconsVisibilityOptions,
};
