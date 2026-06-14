import { local as localStorage } from 'utils/storage';
import variables from 'config/variables';
import { memo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { showReminder } from 'utils/reminder';
import { MdImage, MdFormatPaint, MdChevronRight } from 'react-icons/md';
import { Row, Content, Action } from 'components/Layout/Settings/Item';

import ColourSettings from './Colour';
import CustomSettings from './Custom';
import OnlineSettings from './Online';
import EffectsSettings from './sections/EffectsSettings';

const resolveInitialBackgroundType = () => {
  const storedType = localStorage.get('backgroundType');

  if (storedType === 'random_colour' || storedType === 'random_gradient') {
    localStorage.set('backgroundType', 'colour');
    localStorage.set('backgroundColourMode', storedType);
    return 'colour';
  }

  if (!storedType || storedType === 'api' || storedType === 'photo_pack') {
    localStorage.set('backgroundType', 'custom');
    return 'custom';
  }

  if (storedType === 'colour' && !localStorage.get('backgroundColourMode')) {
    localStorage.set('backgroundColourMode', 'custom');
  }

  return storedType;
};

const BackgroundOptions = memo(({ onBack, pushToNav }) => {
  const [backgroundType, setBackgroundType] = useState(resolveInitialBackgroundType);
  const [backgroundFilter, setBackgroundFilter] = useState(
    localStorage.get('backgroundFilter') || 'none',
  );

  // Expand Modal Width for ALL Background Options
  useEffect(() => {
    const event = new CustomEvent('YITAB_RESIZE_MODAL', { detail: { width: 750 } });
    window.dispatchEvent(event);

    return () => {
      const resetEvent = new CustomEvent('YITAB_RESIZE_MODAL', { detail: { width: 600 } });
      window.dispatchEvent(resetEvent);
    };
  }, []);

  const getBackgroundSettings = () => {
    switch (backgroundType) {
      case 'custom':
        return <CustomSettings />;
      case 'colour':
        return <ColourSettings />;
      case 'online':
        return <OnlineSettings />;
      default:
        break;
    }
    return null;
  };

  const usingImage = backgroundType === 'custom';

  const showSecondaryHeader = typeof onBack === 'function';
  /* Segmented Control Header via Portal */
  const HeaderPortal = document.getElementById('modal-header-center');

  const headerSection = HeaderPortal
    ? createPortal(
      <div className="segmented-control">
        <div
          className={`segment-option ${backgroundType === 'custom' ? 'active' : ''}`}
          onClick={() => {
            localStorage.set('backgroundType', 'custom');
            setBackgroundType('custom');
            showReminder();
          }}
        >
          <MdImage />
          <span>{variables.getMessage('modals.main.settings.sections.background.type.custom_image')}</span>
        </div>
        <div
          className={`segment-option ${backgroundType === 'colour' ? 'active' : ''}`}
          onClick={() => {
            if (!localStorage.get('backgroundColourMode')) {
              localStorage.set('backgroundColourMode', 'custom');
            }
            localStorage.set('backgroundType', 'colour');
            setBackgroundType('colour');
            showReminder();
          }}
        >
          <MdFormatPaint />
          <span>{variables.getMessage('modals.main.settings.sections.background.type.custom_colour')}</span>
        </div>
        <div
          className={`segment-option ${backgroundType === 'online' ? 'active' : ''}`}
          onClick={() => {
            localStorage.set('backgroundType', 'online');
            setBackgroundType('online');
            showReminder();
          }}
        >
          <MdImage />
          <span>{variables.getMessage('modals.main.settings.sections.background.type.online')}</span>
        </div>
      </div>,
      HeaderPortal
    )
    : null;

  const sections = [
    {
      key: 'background-assets',
      content: getBackgroundSettings(),
    },
  ];

  if (usingImage) {
    sections.push({
      key: 'background-effects',
      content: (
        <Row final={true} className="clickable-row" onClick={() => pushToNav({
          id: 'background-advanced',
          label: 'modals.main.settings.sections.advanced.title',
          component: EffectsSettings,
        })}>
          <Content
            title={variables.getMessage('modals.main.settings.sections.advanced.title')}
          />
          <Action>
            <MdChevronRight style={{ fontSize: '1.5rem', opacity: 0.5 }} />
          </Action>
        </Row>
      ),
    });
  }

  return (
    <>
      <div className="background-options-wrapper" style={{ position: 'relative' }}>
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
    </>
  );
});

BackgroundOptions.displayName = 'BackgroundOptions';

export { BackgroundOptions as default, BackgroundOptions };
