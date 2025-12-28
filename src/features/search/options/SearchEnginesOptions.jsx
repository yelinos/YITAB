import variables from 'config/variables';
import { memo, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdCameraAlt, MdPublic, MdTranslate } from 'react-icons/md';

import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { Dropdown } from 'components/Form/Settings';

import searchEngines from '../search_engines.json';
import { SearchEngineLayoutOptions } from './SearchOptions';

const SEARCH_SECTION = 'modals.main.settings.sections.search';

// Filter engines by mode type
const getEnginesForMode = (mode) => {
  return searchEngines.filter((engine) => {
    if (!engine.types) return true;
    return engine.types.includes(mode);
  });
};

const ENGINE_MODES = [
  {
    id: 'web',
    icon: MdPublic,
    labelKey: 'widgets.search_type.web',
    settingKey: 'searchEngine',
    titleKey: `${SEARCH_SECTION}.web_engine`,
    subtitleKey: `${SEARCH_SECTION}.web_engine_subtitle`,
  },
  {
    id: 'images',
    icon: MdCameraAlt,
    labelKey: 'widgets.search_type.images',
    settingKey: 'imageEngine',
    titleKey: `${SEARCH_SECTION}.image_engine`,
    subtitleKey: `${SEARCH_SECTION}.image_engine_subtitle`,
  },
  {
    id: 'translate',
    icon: MdTranslate,
    labelKey: 'widgets.search_type.translate',
    settingKey: 'translateEngine',
    titleKey: `${SEARCH_SECTION}.translate_engine`,
    subtitleKey: `${SEARCH_SECTION}.translate_engine_subtitle`,
  },
];

const SearchEnginesOptions = memo(() => {
  const [activeMode, setActiveMode] = useState('web');
  const currentMode = ENGINE_MODES.find((mode) => mode.id === activeMode) || ENGINE_MODES[0];

  const engineItems = useMemo(() => {
    return getEnginesForMode(currentMode.id).map((engine) => ({
      value: engine.id,
      text: engine.name,
    }));
  }, [currentMode.id]);

  /* Segmented Control Header via Portal */
  const HeaderPortal = document.getElementById('modal-header-center');
  const headerSection = HeaderPortal
    ? createPortal(
      <div className="segmented-control">
        {ENGINE_MODES.map((mode) => {
          const Icon = mode.icon;
          return (
            <div
              key={mode.id}
              className={`segment-option ${activeMode === mode.id ? 'active' : ''}`}
              onClick={() => setActiveMode(mode.id)}
            >
              <Icon />
              <span>{variables.getMessage(mode.labelKey) || mode.id}</span>
            </div>
          );
        })}
      </div>,
      HeaderPortal,
    )
    : null;

  const sections = [
    {
      key: 'search-engine-picker',
      content: (
        <Row final={true}>
          <Content
            title={variables.getMessage(currentMode.titleKey)}
            subtitle={variables.getMessage(currentMode.subtitleKey)}
          />
          <Action>
            <Dropdown
              name={currentMode.settingKey}
              category="search"
              items={engineItems}
            />
          </Action>
        </Row>
      ),
    },
    {
      key: 'search-engine-layout',
      content: <SearchEngineLayoutOptions final={true} mode={currentMode.id} />,
    },
  ];

  return (
    <div className="search-engines-options-wrapper" style={{ position: 'relative' }}>
      {headerSection}
      {sections.map((section, index) => (
        <section
          key={section.key}
          className="settingsCard settings-section"
          style={{ '--card-index': index }}
        >
          {section.content}
        </section>
      ))}
    </div>
  );
});

SearchEnginesOptions.displayName = 'SearchEnginesOptions';

export { SearchEnginesOptions as default, SearchEnginesOptions };
