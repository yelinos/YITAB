import variables from 'config/variables';

import { Header, Row, Content, Action, PreferencesWrapper } from 'components/Layout/Settings';
import { Dropdown, Slider } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';

import searchEngines from '../search_engines.json';

const SEARCH_SECTION = 'modals.main.settings.sections.search';

const SearchEngineOptions = () => (
  <Row>
    <Content
      title={variables.getMessage(`${SEARCH_SECTION}.search_engine`)}
      subtitle={variables.getMessage(`${SEARCH_SECTION}.search_engine_subtitle`)}
    />
    <Action>
      <Dropdown
        name="searchEngine"
        category="search"
        items={searchEngines.map((engine) => ({
          value: engine.id,
          text: engine.name,
        }))}
      />
    </Action>
  </Row>
);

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

const SearchOptions = () => {

  return (
    <>
      <Header
        title={variables.getMessage(`${SEARCH_SECTION}.title`)}
        setting="searchBar"
        category="widgets"
        visibilityToggle={true}
      />
      <PreferencesWrapper setting="searchBar" category="widgets" visibilityToggle={true}>
        <SearchEngineOptions />
        <SearchEngineLayoutOptions />
        <SearchPositionOptions />
        <SearchSizeOptions />
      </PreferencesWrapper>
    </>
  );
};

export { SearchOptions as default, SearchOptions };
