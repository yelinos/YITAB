import variables from 'config/variables';

import { Header, Row, Content, Action, PreferencesWrapper } from 'components/Layout/Settings';
import { Dropdown, Slider } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';

import searchEngines from '../search_engines.json';

const SEARCH_SECTION = 'modals.main.settings.sections.search';

// Filter engines by mode type
const getEnginesForMode = (mode) => {
  return searchEngines.filter((engine) => {
    if (!engine.types) return true;
    return engine.types.includes(mode);
  });
};

const SearchEngineLayoutOptions = () => (
  <Row>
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
        name="searchEngineLayout"
        category="search"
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

const startPositionEdit = () => {
  localStorage.setItem('searchPositionEditing', 'true');
  EventBus.emit('refresh', 'search');
  EventBus.emit('search-position-edit');
};

const resetPositionToDefault = () => {
  localStorage.removeItem('searchPositionCustom');
  localStorage.setItem('searchSize', '100');
  EventBus.emit('refresh', 'search');
};

const SearchPositionOptions = () => (
  <Row>
    <Content
      title={
        variables.getMessage(`${SEARCH_SECTION}.position`) ||
        'Search position'
      }
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.position_subtitle`) ||
        'Click to set, then drag the search bar on the main page'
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

const SearchSizeOptions = () => (
  <Row final={true}>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.size`) || 'Search size'}
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.size_subtitle`) ||
        'Adjust the size of the search bar'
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

const SearchEngineEntry = ({ onOpen }) => (
  <Row>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.engines_title`) || '搜索引擎设置'}
      subtitle={variables.getMessage(`${SEARCH_SECTION}.engines_subtitle`) || '分别配置网页、图片和翻译使用的搜索引擎'}
    />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage(`${SEARCH_SECTION}.engines_action`) || '打开'}
        onClick={onOpen}
      />
    </Action>
  </Row>
);

const SearchOptions = ({ onOpenEngines }) => {
  return (
    <>
      <Header
        title={variables.getMessage(`${SEARCH_SECTION}.title`)}
        setting="searchBar"
        category="widgets"
        visibilityToggle={true}
      />
      <PreferencesWrapper setting="searchBar" category="widgets" visibilityToggle={true}>
        <SearchEngineEntry onOpen={onOpenEngines} />
        <SearchEngineLayoutOptions />
        <SearchPositionOptions />
        <SearchSizeOptions />
      </PreferencesWrapper>
    </>
  );
};

// Secondary page component for engine settings
const SearchEngineSettings = ({ onBack }) => {
  const showSecondaryHeader = typeof onBack === 'function';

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
      <Row final={true}>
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

export { SearchOptions as default, SearchOptions, SearchEngineSettings };
