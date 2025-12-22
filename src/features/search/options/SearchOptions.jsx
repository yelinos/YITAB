import variables from 'config/variables';

import { Header, Row, Content, Action, PreferencesWrapper } from 'components/Layout/Settings';
import { Checkbox, Dropdown, Slider } from 'components/Form/Settings';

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

const SearchLayoutOptions = () => (
  <Row>
    <Content
      title={
        variables.getMessage(`${SEARCH_SECTION}.position`) ||
        'Search position'
      }
      subtitle={
        variables.getMessage(`${SEARCH_SECTION}.position_subtitle`) ||
        'Move the search bar to the top center of the screen'
      }
    />
    <Action>
      <Dropdown
        name="searchPosition"
        category="search"
        items={[
          {
            value: 'left',
            text:
              variables.getMessage(`${SEARCH_SECTION}.position_left`) ||
              'Top left',
          },
          {
            value: 'center',
            text:
              variables.getMessage(`${SEARCH_SECTION}.position_top_center`) ||
              'Top center',
          },
        ]}
      />
    </Action>
  </Row>
);

const SearchSizeOptions = () => (
  <Row>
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
        max="220"
        step="5"
        default="100"
        category="search"
      />
    </Action>
  </Row>
);

const AdditionalOptions = () => (
  <Row final={true}>
    <Content
      title={variables.getMessage('modals.main.settings.additional_settings')}
      subtitle={variables.getMessage(`${SEARCH_SECTION}.additional`)}
    />
    <Action>
      {/* not supported on firefox */}
      {navigator.userAgent.includes('Chrome') && typeof InstallTrigger === 'undefined' ? (
        <Checkbox
          name="voiceSearch"
          text={variables.getMessage(`${SEARCH_SECTION}.voice_search`)}
          category="search"
        />
      ) : null}
      <Checkbox
        name="searchFocus"
        text={variables.getMessage(`${SEARCH_SECTION}.focus`)}
        category="search"
        element=".other"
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
        <SearchLayoutOptions />
        <SearchSizeOptions />
        <AdditionalOptions />
      </PreferencesWrapper>
    </>
  );
};

export { SearchOptions as default, SearchOptions };
