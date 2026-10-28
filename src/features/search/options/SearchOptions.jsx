import variables from 'config/variables';

import {
  Row,
  Content,
  Action,
  SectionShell,
  SettingsEntryRow,
  PositionEditRow,
} from 'components/Layout/Settings';
import { Dropdown, Switch } from 'components/Form/Settings';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { local as localStorage } from 'utils/storage';
import { startFeatureEdit } from 'utils/settings/editMode';

import { SEARCH_SECTION } from '../constants';

const SEARCH_ENGINE_LAYOUT_KEY = 'searchEngineLayout';

const resolveSearchEngineLayoutKey = (mode) => {
  if (!mode) {
    return SEARCH_ENGINE_LAYOUT_KEY;
  }
  return `${SEARCH_ENGINE_LAYOUT_KEY}.${mode}`;
};

const resolveSearchEngineLayoutDefault = (mode) => {
  const specificKey = resolveSearchEngineLayoutKey(mode);
  const specificValue = localStorage.get(specificKey);
  if (specificValue === 'horizontal' || specificValue === 'vertical') {
    return specificValue;
  }
  const globalValue = localStorage.get(SEARCH_ENGINE_LAYOUT_KEY);
  if (globalValue === 'horizontal' || globalValue === 'vertical') {
    return globalValue;
  }
  return 'vertical';
};

const SearchEngineLayoutOptions = ({ final = false, mode }) => (
  <SearchEngineLayoutOptionsInternal final={final} mode={mode} />
);

const SearchEngineLayoutOptionsInternal = ({ final = false, mode }) => {
  const key = resolveSearchEngineLayoutKey(mode);
  const defaultValue = resolveSearchEngineLayoutDefault(mode);

  return (
    <Row final={final}>
      <Content
        title={
          variables.getMessage(`${SEARCH_SECTION}.search_engine_layout`) ||
          'Search engine list layout'
        }
      />
      <Action>
        <Dropdown
          key={key}
          name={key}
          category="search"
          defaultValue={defaultValue}
          items={[
            {
              value: 'vertical',
              text:
                variables.getMessage(`${SEARCH_SECTION}.search_engine_layout_vertical`) ||
                'Vertical',
            },
            {
              value: 'horizontal',
              text:
                variables.getMessage(`${SEARCH_SECTION}.search_engine_layout_horizontal`) ||
                'Horizontal',
            },
          ]}
        />
      </Action>
    </Row>
  );
};

const startPositionEdit = () => {
  startFeatureEdit({
    editingKey: 'searchPositionEditing',
    event: EVENT.SEARCH_POSITION_EDIT,
    category: REFRESH_CATEGORY.SEARCH,
  });
};

const resetPositionToDefault = () => {
  localStorage.remove('searchPositionCustom');
  localStorage.set('searchSize', '100');
  EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.SEARCH);
};

const SearchPositionOptions = ({ final = false }) => (
  <PositionEditRow
    final={final}
    title={variables.getMessage(`${SEARCH_SECTION}.settings_title`) || '搜索栏设置'}
    editLabel={variables.getMessage(`${SEARCH_SECTION}.position_action`) || 'Set position'}
    resetLabel={variables.getMessage(`${SEARCH_SECTION}.position_reset`) || 'Reset'}
    onEdit={startPositionEdit}
    onReset={resetPositionToDefault}
  />
);

const SearchVisibilityOptions = ({ final = true }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.visibility`) || '显示搜索栏'}
    />
    <Action>
      <Switch
        name="searchBar"
        category="widgets"
      />
    </Action>
  </Row>
);

const SearchMultilineOptions = ({ final = true }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.multiline`) || '多行输入模式'}
    />
    <Action>
      <Switch
        name="searchMultiline"
        category="search"
        defaultValue={true}
      />
    </Action>
  </Row>
);

const SearchBarShell = ({ children, showHeader = true, hideTitle = false }) => (
  <SectionShell showHeader={showHeader} hideTitle={hideTitle} title={variables.getMessage(`${SEARCH_SECTION}.title`)}>
    {children}
  </SectionShell>
);

const SearchOptions = ({ showHeader = true, hideTitle = false, onOpenSearchEngines = () => {}, onOpenSearchStyle = () => {} }) => {
  return (
    <SearchBarShell showHeader={showHeader} hideTitle={hideTitle}>
      <SettingsEntryRow
        title={variables.getMessage(`${SEARCH_SECTION}.engines_title`) || '搜索引擎设置'}
        actionLabel={variables.getMessage(`${SEARCH_SECTION}.engines_action`) || 'Open'}
        onOpen={onOpenSearchEngines}
      />
      <SettingsEntryRow
        title={variables.getMessage(`${SEARCH_SECTION}.style_title`) || '搜索栏样式'}
        actionLabel={variables.getMessage(`${SEARCH_SECTION}.style_action`) || 'Open'}
        onOpen={onOpenSearchStyle}
      />
      <SearchPositionOptions />
      <SearchMultilineOptions final={false} />
      <SearchVisibilityOptions final={true} />
    </SearchBarShell>
  );
};

// Secondary page component for engine settings

export {
  SearchOptions as default,
  SearchOptions,
  SearchEngineLayoutOptions,
  SearchPositionOptions,
  SearchVisibilityOptions,
  SearchMultilineOptions,
};
