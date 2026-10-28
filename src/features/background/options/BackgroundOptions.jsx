import { local as localStorage } from 'utils/storage';
import variables from 'config/variables';
import { memo, useState, useEffect } from 'react';
import { SegmentedControlPortal } from 'components/Elements/SegmentedControlPortal';
import { SettingsCardList } from 'components/Layout/Settings/SettingsCardList';
import { showReminder } from 'utils/reminder';
import { MdImage, MdFormatPaint, MdChevronRight } from 'react-icons/md';
import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { resolveBackgroundType } from '../api/backgroundLoader';

import ColourSettings from './Colour';
import CustomSettings from './Custom';
import OnlineSettings from './Online';
import EffectsSettings from './sections/EffectsSettings';

const BackgroundOptions = memo(({ pushToNav }) => {
  const [backgroundType, setBackgroundType] = useState(resolveBackgroundType);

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

  const changeType = (type) => {
    if (type === 'colour' && !localStorage.get('backgroundColourMode')) {
      localStorage.set('backgroundColourMode', 'custom');
    }
    localStorage.set('backgroundType', type);
    setBackgroundType(type);
    showReminder();
  };
  const typeOptions = [
    { key: 'custom', icon: <MdImage />, labelKey: 'custom_image' },
    { key: 'colour', icon: <MdFormatPaint />, labelKey: 'custom_colour' },
    { key: 'online', icon: <MdImage />, labelKey: 'online' },
  ].map((option) => ({
    ...option,
    label: variables.getMessage(`modals.main.settings.sections.background.type.${option.labelKey}`),
    active: backgroundType === option.key,
    onClick: () => changeType(option.key),
  }));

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
        <SegmentedControlPortal options={typeOptions} />
        <SettingsCardList sections={sections} />
      </div>
    </>
  );
});

BackgroundOptions.displayName = 'BackgroundOptions';

export { BackgroundOptions as default, BackgroundOptions };
