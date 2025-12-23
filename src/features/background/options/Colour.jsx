import variables from 'config/variables';
import { useState } from 'react';
import ColorPicker from 'react-best-gradient-color-picker';
import { toast } from 'react-toastify';
import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { MdRefresh } from 'react-icons/md';
import { showReminder } from 'utils/reminder';
import { Radio } from 'components/Form/Settings';

import '../scss/_colourpicker.scss';

const COLOUR_MODE_OPTIONS = [
  {
    key: 'custom',
    label: 'modals.main.settings.sections.background.colour.mode.custom',
  },
  {
    key: 'random_colour',
    label: 'modals.main.settings.sections.background.colour.mode.random',
  },
  {
    key: 'random_gradient',
    label: 'modals.main.settings.sections.background.colour.mode.gradient',
  },
];

const resolveInitialMode = () => {
  const storedMode = localStorage.getItem('backgroundColourMode');
  if (COLOUR_MODE_OPTIONS.some((option) => option.key === storedMode)) {
    return storedMode;
  }

  localStorage.setItem('backgroundColourMode', 'custom');
  return 'custom';
};

const ColourOptions = () => {
  const [colourMode, setColourMode] = useState(resolveInitialMode);
  const [colour, setColour] = useState(
    localStorage.getItem('customBackgroundColour') || 'rgba(0, 0, 0, 0)',
  );

  const changeColour = (output) => {
    setColour(output);
    localStorage.setItem('customBackgroundColour', output);
    showReminder();
  };

  const changeMode = (value) => {
    setColourMode(value);
    showReminder();
  };

  const resetColour = () => {
    setColour('rgba(0, 0, 0, 0)');
    localStorage.setItem('customBackgroundColour', 'rgba(0, 0, 0, 0)');
    toast(variables.getMessage('toasts.reset'));
    showReminder();
  };

  return (
    <>
      <Row final={colourMode !== 'custom'}>
        <Content
          title={variables.getMessage('modals.main.settings.sections.background.colour.title')}
          subtitle={variables.getMessage(
            'modals.main.settings.sections.background.colour.subtitle',
          )}
        />
        <Action>
          <div className="colourModeControls">
            <Radio
              title={variables.getMessage(
                'modals.main.settings.sections.background.colour.mode.title',
              )}
              smallTitle={true}
              name="backgroundColourMode"
              options={COLOUR_MODE_OPTIONS.map((option) => ({
                name: variables.getMessage(option.label),
                value: option.key,
              }))}
              category="background"
              element="#backgroundImage"
              onChange={changeMode}
            />
          </div>
        </Action>
      </Row>
      {colourMode === 'custom' && (
        <Row final={true}>
          <Content
            title={variables.getMessage(
              'modals.main.settings.sections.background.source.custom_colour',
            )}
            subtitle={variables.getMessage(
              'modals.main.settings.sections.background.colour.picker.subtitle',
            )}
          />
          <Action>
            <div className="colourPickerControls">
              <ColorPicker
                value={colour}
                onChange={changeColour}
                hideEyeDrop={true}
                hideColorGuide={true}
                hidePresets={true}
                height={147}
              />
              <div className="colourReset">
                <span className="link" onClick={() => resetColour()}>
                  <MdRefresh />
                  {variables.getMessage('modals.main.settings.buttons.reset')}
                </span>
              </div>
            </div>
          </Action>
        </Row>
      )}
    </>
  );
};

export { ColourOptions as default, ColourOptions };
