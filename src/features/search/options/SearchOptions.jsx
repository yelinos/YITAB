import variables from 'config/variables';

import { Header, Row, Content, Action } from 'components/Layout/Settings';
import { Dropdown, Slider, Switch } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';

import searchEngines from '../search_engines.json';

const SEARCH_SECTION = 'modals.main.settings.sections.search';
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

const SearchEnginesEntry = ({ onOpenSearchEngines = () => {}, final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.engines_title`) || '搜索引擎设置'}
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.engines_subtitle`) ||
        '选择网页、图片与翻译使用的搜索引擎'
      }
    />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage(`${SEARCH_SECTION}.engines_action`) || 'Open'}
        onClick={onOpenSearchEngines}
      />
    </Action>
  </Row>
);

const SearchStyleEntry = ({ onOpenSearchStyle = () => {}, final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.style_title`) || '搜索栏样式'}
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.style_subtitle`) ||
        '调整搜索栏的外观、透明度和圆角'
      }
    />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage(`${SEARCH_SECTION}.style_action`) || 'Open'}
        onClick={onOpenSearchStyle}
      />
    </Action>
  </Row>
);

// Filter engines by mode type
const getEnginesForMode = (mode) => {
  return searchEngines.filter((engine) => {
    if (!engine.types) return true;
    return engine.types.includes(mode);
  });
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
        subtitle={
          variables.getMessage(`${SEARCH_SECTION}.search_engine_layout_subtitle`) ||
          'Choose a horizontal or vertical layout for the search engine list'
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
  localStorage.set('searchPositionEditing', 'true');
  EventBus.emitBuffered('refresh', 'search');
  EventBus.emit('search-position-edit');
};

const resetPositionToDefault = () => {
  localStorage.remove('searchPositionCustom');
  localStorage.set('searchSize', '100');
  EventBus.emitBuffered('refresh', 'search');
};

const SearchPositionOptions = ({ final = false }) => (
  <Row final={final}>
    <Content
      title={
        variables.getMessage(`${SEARCH_SECTION}.settings_title`) ||
        '搜索栏设置'
      }
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.settings_subtitle`) ||
        '调整搜索栏的位置和大小'
      }
    />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage(`${SEARCH_SECTION}.position_action`) || 'Set position'}
        onClick={startPositionEdit}
      />
      <Button
        type="secondary"
        label={variables.getMessage(`${SEARCH_SECTION}.position_reset`) || 'Reset'}
        onClick={resetPositionToDefault}
      />
    </Action>
  </Row>
);

const SearchSizeOptions = ({ final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.size`) || 'Search size'}
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.size_subtitle`) ||
        'Adjust the scale of the search bar'
      }
    />
    <Action>
      <Slider
        name="searchSize"
        min="50"
        max="300"
        step="5"
        default="100"
        category="search"
      />
    </Action>
  </Row>
);

const SearchVisibilityOptions = ({ final = true }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.visibility`) || '显示搜索栏'}
      subtitle={variables.getMessage(`${SEARCH_SECTION}.visibility_subtitle`) || '控制搜索栏是否在主页面显示'}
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
      subtitle={variables.getMessage(`${SEARCH_SECTION}.multiline_subtitle`) || '允许搜索框自动扩展以支持多行输入 (Shift+Enter 换行)'}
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
  <>
    {showHeader ? (
      <Header
        title={variables.getMessage(`${SEARCH_SECTION}.title`)}
        hideTitle={hideTitle}
      />
    ) : null}
    {children}
  </>
);

const SearchLayoutPage = ({ compact = false }) => (
  <SearchBarShell hideTitle={compact}>
    <SearchEngineLayoutOptions final={true} />
  </SearchBarShell>
);

const SearchPositionPage = ({ compact = false }) => (
  <SearchBarShell hideTitle={compact}>
    <SearchPositionOptions final={true} />
  </SearchBarShell>
);

const SearchSizePage = ({ compact = false }) => (
  <SearchBarShell hideTitle={compact}>
    <SearchSizeOptions final={true} />
  </SearchBarShell>
);

const SearchOptions = ({ showHeader = true, hideTitle = false, onOpenSearchEngines = () => {}, onOpenSearchStyle = () => {} }) => {
  return (
    <SearchBarShell showHeader={showHeader} hideTitle={hideTitle}>
      <SearchEnginesEntry onOpenSearchEngines={onOpenSearchEngines} />
      <SearchStyleEntry onOpenSearchStyle={onOpenSearchStyle} />
      <SearchPositionOptions />
      <SearchMultilineOptions final={false} />
      <SearchVisibilityOptions final={true} />
    </SearchBarShell>
  );
};

// Secondary page component for engine settings
const SearchEngineSettings = ({ onBack, compactHeader = false, final = true }) => {
  const showSecondaryHeader = typeof onBack === 'function' && !compactHeader;

  return (
    <>
      <Header
        title={
          showSecondaryHeader
            ? variables.getMessage('modals.main.navbar.settings')
            : variables.getMessage(`${SEARCH_SECTION}.engines_title`) || '搜索引擎设置'
        }
        secondaryTitle={
          showSecondaryHeader
            ? variables.getMessage(`${SEARCH_SECTION}.engines_title`) || '搜索引擎设置'
            : undefined
        }
        goBack={showSecondaryHeader ? onBack : undefined}
        hideTitle={compactHeader}
      />
      <Row>
        <Content
          title={variables.getMessage(`${SEARCH_SECTION}.web_engine`) || '网页搜索引擎'}
          subtitle={variables.getMessage(`${SEARCH_SECTION}.web_engine_subtitle`) || '选择网页搜索使用的引擎'}
        />
        <Action>
          <Dropdown
            name="searchEngine"
            category="search"
            items={getEnginesForMode('web').map((engine) => ({
              value: engine.id,
              text: engine.name,
            }))}
          />
        </Action>
      </Row>
      <Row>
        <Content
          title={variables.getMessage(`${SEARCH_SECTION}.image_engine`) || '图片搜索引擎'}
          subtitle={variables.getMessage(`${SEARCH_SECTION}.image_engine_subtitle`) || '选择图片搜索使用的引擎'}
        />
        <Action>
          <Dropdown
            name="imageEngine"
            category="search"
            items={getEnginesForMode('images').map((engine) => ({
              value: engine.id,
              text: engine.name,
            }))}
          />
        </Action>
      </Row>
      <Row final={final}>
        <Content
          title={variables.getMessage(`${SEARCH_SECTION}.translate_engine`) || '翻译引擎'}
          subtitle={variables.getMessage(`${SEARCH_SECTION}.translate_engine_subtitle`) || '选择翻译使用的引擎'}
        />
        <Action>
          <Dropdown
            name="translateEngine"
            category="search"
            items={getEnginesForMode('translate').map((engine) => ({
              value: engine.id,
              text: engine.name,
            }))}
          />
        </Action>
      </Row>
    </>
  );
};

export {
  SearchOptions as default,
  SearchOptions,
  SearchEngineLayoutOptions,
  SearchPositionOptions,
  SearchSizeOptions,
  SearchVisibilityOptions,
  SearchMultilineOptions,
  SearchEngineSettings,
  SearchLayoutPage,
  SearchPositionPage,
  SearchSizePage,
};
