import variables from 'config/variables';

import { Header, Row, Content, Action } from 'components/Layout/Settings';
import { Slider, Switch } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { local as localStorage } from 'utils/storage';

const ICONS_SECTION = 'modals.main.settings.sections.icons';

const startPositionEdit = () => {
    localStorage.set('iconPositionEditing', 'true');
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.ICONS);
    EventBus.emit(EVENT.ICON_POSITION_EDIT);
};

const resetPositionToDefault = () => {
    localStorage.remove('iconPositionCustom');
    localStorage.set('iconSize', '100');
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.ICONS);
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

const IconsOpenInNewTabOptions = ({ final = false }) => (
    <Row final={final}>
        <Content
            title={variables.getMessage(`${ICONS_SECTION}.open_new_tab`) || '在新标签页打开'}
            subtitle={
                variables.getMessage(`${ICONS_SECTION}.open_new_tab_subtitle`) ||
                '点击书签图标时是否在新标签页打开'
            }
        />
        <Action>
            <Switch name="iconOpenInNewTab" category="icons" defaultValue={false} />
        </Action>
    </Row>
);

const IconsWidgetsEntry = ({ onOpenIconsWidgets = () => { }, final = false }) => (
    <Row final={final}>
        <Content
            title={variables.getMessage(`${ICONS_SECTION}.widgets_title`) || '小组件'}
            subtitle={
                variables.getMessage(`${ICONS_SECTION}.widgets_subtitle`) ||
                '添加时间与天气小组件，并调整摆放位置'
            }
        />
        <Action>
            <Button
                type="settings"
                label={variables.getMessage(`${ICONS_SECTION}.widgets_action`) || '打开'}
                onClick={onOpenIconsWidgets}
            />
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
    onOpenIconsWidgets = () => { },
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
            <IconsOpenInNewTabOptions final={false} />
            <IconsWidgetsEntry onOpenIconsWidgets={onOpenIconsWidgets} final={false} />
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
    IconsOpenInNewTabOptions,
};
