import variables from 'config/variables';
import { memo, useState } from 'react';

import { Header } from 'components/Layout/Settings';

import ColourSettings from './Colour';
import CustomSettings from './Custom';
import EffectsSettings from './sections/EffectsSettings';
import SourceSection from './sections/SourceSection';

const resolveInitialBackgroundType = () => {
  const storedType = localStorage.getItem('backgroundType');

  if (storedType === 'random_colour' || storedType === 'random_gradient') {
    localStorage.setItem('backgroundType', 'colour');
    localStorage.setItem('backgroundColourMode', storedType);
    return 'colour';
  }

  if (!storedType || storedType === 'api' || storedType === 'photo_pack') {
    localStorage.setItem('backgroundType', 'custom');
    return 'custom';
  }

  if (storedType === 'colour' && !localStorage.getItem('backgroundColourMode')) {
    localStorage.setItem('backgroundColourMode', 'custom');
  }

  return storedType;
};

const BackgroundOptions = memo(({ onBack }) => {
  const [backgroundType, setBackgroundType] = useState(resolveInitialBackgroundType);
  const [backgroundFilter, setBackgroundFilter] = useState(
    localStorage.getItem('backgroundFilter') || 'none',
  );

  const getBackgroundSettings = () => {
    switch (backgroundType) {
      case 'custom':
        return <CustomSettings />;
      case 'colour':
        return <ColourSettings />;
      default:
        break;
    }
    return null;
  };

  const usingImage = backgroundType === 'custom';

  const showSecondaryHeader = typeof onBack === 'function';
  const sections = [
    {
      key: 'background-source',
      content: (
        <>
          <Header
            title={
              showSecondaryHeader
                ? variables.getMessage('modals.main.navbar.settings')
                : variables.getMessage('modals.main.settings.sections.background.title')
            }
            secondaryTitle={
              showSecondaryHeader
                ? variables.getMessage('modals.main.settings.sections.background.title')
                : undefined
            }
            goBack={showSecondaryHeader ? onBack : undefined}
            setting="background"
            category="background"
            element="#backgroundImage"
          />
          <SourceSection
            onTypeChange={(value) => {
              if (value === 'colour' && !localStorage.getItem('backgroundColourMode')) {
                localStorage.setItem('backgroundColourMode', 'custom');
              }
              setBackgroundType(value);
            }}
            final={true}
          />
        </>
      ),
    },
    {
      key: 'background-assets',
      content: getBackgroundSettings(),
    },
  ];

  if (usingImage) {
    sections.push({
      key: 'background-effects',
      content: (
        <EffectsSettings
          backgroundFilter={backgroundFilter}
          onFilterChange={(value) => setBackgroundFilter(value)}
          final={true}
        />
      ),
    });
  }

  return (
    <>
      {sections.map((section, index) => (
        <section
          key={section.key}
          className="settingsCard"
          style={{ '--card-index': index }}
        >
          {section.content}
        </section>
      ))}
    </>
  );
});

BackgroundOptions.displayName = 'BackgroundOptions';

export { BackgroundOptions as default, BackgroundOptions };
