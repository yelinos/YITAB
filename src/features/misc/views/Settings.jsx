import variables from 'config/variables';
import { memo, useState } from 'react';

import { SearchOptions, SearchEngineSettings } from 'features/search';
import { BackgroundOptions } from 'features/background';
import { AdvancedOptions, AppearanceOptions, BackgroundEntry, StylePresets } from '../sections';

function Settings() {
  const [secondaryPage, setSecondaryPage] = useState(null);

  const sections = [
    {
      label: 'modals.main.settings.sections.appearance.title',
      name: 'appearance',
      component: AppearanceOptions,
    },
    {
      label: 'modals.main.settings.sections.background.title',
      name: 'background-entry',
      component: BackgroundEntry,
      props: {
        onOpen: () => setSecondaryPage('background'),
      },
    },
    {
      label: 'modals.main.settings.sections.search.title',
      name: 'search',
      component: SearchOptions,
      props: {
        onOpenEngines: () => setSecondaryPage('search-engines'),
      },
    },
    {
      label: 'modals.main.settings.sections.advanced.title',
      name: 'advanced',
      component: AdvancedOptions,
      props: {
        onOpenStylePresets: () => setSecondaryPage('style-presets'),
      },
    },
  ];

  if (secondaryPage === 'style-presets') {
    return (
      <div className="modalTabContent settingsPanel">
        <div className="settingsPanelScroll">
          <section className="settingsCard" aria-label={variables.getMessage('modals.main.settings.sections.presets.title')}>
            <StylePresets onBack={() => setSecondaryPage(null)} />
          </section>
        </div>
      </div>
    );
  }

  if (secondaryPage === 'background') {
    return (
      <div className="modalTabContent settingsPanel">
        <div className="settingsPanelScroll">
          <BackgroundOptions onBack={() => setSecondaryPage(null)} />
        </div>
      </div>
    );
  }

  if (secondaryPage === 'search-engines') {
    return (
      <div className="modalTabContent settingsPanel">
        <div className="settingsPanelScroll">
          <section className="settingsCard" aria-label={variables.getMessage('modals.main.settings.sections.search.engines_title')}>
            <SearchEngineSettings onBack={() => setSecondaryPage(null)} />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="modalTabContent settingsPanel">
      <div className="settingsPanelScroll">
        {sections.map(({ label, name, component: Component, props }, index) => (
          <section
            key={name}
            id={`settings-${name}`}
            className="settingsCard"
            style={{ '--card-index': index }}
            aria-label={variables.getMessage(label)}
          >
            <Component {...props} />
          </section>
        ))}
      </div>
    </div>
  );
}

export default memo(Settings);
