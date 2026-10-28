import { Button } from 'components/Elements/Button';
import { local as localStorage } from 'utils/storage';
import variables from 'config/variables';
import { useState } from 'react';
import ColorPicker from 'react-best-gradient-color-picker';
import { toast } from 'react-toastify';
import { Row, Content, Action } from 'components/Layout/Settings/Item';
import { MdRefresh } from 'react-icons/md';
import { showReminder } from 'utils/reminder';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';

import '../scss/_colourpicker.scss';

const COLOUR_MODE_OPTIONS = [
  {
    key: 'custom',
    label: 'modals.main.settings.sections.background.colour.mode.custom',
    description: 'modals.main.settings.sections.background.colour.mode.custom_desc',
  },
  {
    key: 'random_colour',
    label: 'modals.main.settings.sections.background.colour.mode.random',
    description: 'modals.main.settings.sections.background.colour.mode.random_desc',
  },
  {
    key: 'random_gradient',
    label: 'modals.main.settings.sections.background.colour.mode.gradient',
    description: 'modals.main.settings.sections.background.colour.mode.gradient_desc',
  },
];

const COLOUR_SWATCHES = [
  '#0FB9B1',
  '#00D1C1',
  '#41D35D',
  '#F7B500',
  '#E84026',
  '#8B5CF6',
  '#EC4899',
  '#111827',
  '#FFFFFF',
  'rgba(0, 0, 0, 0)',
];

const resolveInitialMode = () => {
  const storedMode = localStorage.get('backgroundColourMode');
  if (COLOUR_MODE_OPTIONS.some((option) => option.key === storedMode)) {
    return storedMode;
  }

  localStorage.set('backgroundColourMode', 'custom');
  return 'custom';
};

const ColourOptions = () => {
  const [colourMode, setColourMode] = useState(resolveInitialMode);
  const [colour, setColour] = useState(
    localStorage.get('customBackgroundColour') || 'rgba(0, 0, 0, 0)',
  );
  const hueLabel =
    variables.getMessage('modals.main.settings.sections.background.colour.picker.hue_label') ||
    'Hue';
  const opacityLabel =
    variables.getMessage('modals.main.settings.sections.background.colour.picker.opacity_label') ||
    'Opacity';
  const pickerLabelStyles = {
    '--colour-label-hue': JSON.stringify(hueLabel),
    '--colour-label-opacity': JSON.stringify(opacityLabel),
  };

  const changeColour = (output) => {
    setColour(output);
    localStorage.set('customBackgroundColour', output);
    showReminder();
  };

  const changeMode = (value) => {
    if (value === colourMode) {
      return;
    }
    localStorage.set('backgroundColourMode', value);
    setColourMode(value);
    showReminder();
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.BACKGROUND);
  };

  const resetColour = () => {
    setColour('rgba(0, 0, 0, 0)');
    localStorage.set('customBackgroundColour', 'rgba(0, 0, 0, 0)');
    toast(variables.getMessage('toasts.reset'));
    showReminder();
  };

  return (
    <>
      <Row final={colourMode !== 'custom'} className="colourModeRow">
        <Content
          title={variables.getMessage('modals.main.settings.sections.background.colour.title')}
          subtitle={variables.getMessage(
            'modals.main.settings.sections.background.colour.subtitle',
          )}
        />
        <Action>
          <div className="colourModeControls">
            <div
              className="colourModeGrid"
              role="group"
              aria-label={variables.getMessage(
                'modals.main.settings.sections.background.colour.mode.title',
              )}
            >
              {COLOUR_MODE_OPTIONS.map((option) => {
                const label = variables.getMessage(option.label);
                const description = variables.getMessage(option.description);
                const isActive = colourMode === option.key;
                const previewStyle =
                  option.key === 'custom' ? { '--colour-preview': colour } : undefined;

                return (
                  <Button variant="optionCard" active={isActive}
                    key={option.key}
                    type="button"
                    className={`colourModeCard ${isActive ? 'active' : ''}`}
                    onClick={() => changeMode(option.key)}
                    aria-pressed={isActive}
                  >
                    <span
                      className={`colourModePreview colourModePreview--${option.key}`}
                      style={previewStyle}
                    />
                    <span className="colourModeText">
                      <span className="colourModeLabel">{label}</span>
                      <span className="colourModeDescription">{description}</span>
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        </Action>
      </Row>
      {colourMode === 'custom' && (
        <Row final={true} className="colourPickerRow">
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
              <div className="colourPickerPanel" style={pickerLabelStyles}>
                <div className="colourHeader">
                  <div className="colourPreview" style={{ '--colour-preview': colour }} />
                  <div className="colourMeta">
                    <span className="colourValueLabel">
                      {variables.getMessage(
                        'modals.main.settings.sections.background.colour.picker.value_label',
                      ) || 'Current colour'}
                    </span>
                    <span className="colourValue">{colour}</span>
                  </div>
                  <Button variant="ghost" type="button" className="colourResetButton" onClick={resetColour}>
                    <MdRefresh />
                    {variables.getMessage('modals.main.settings.buttons.reset')}
                  </Button>
                </div>
                <div className="colourSectionTitle">
                  {variables.getMessage(
                    'modals.main.settings.sections.background.colour.picker.swatches_title',
                  ) || 'Popular colours'}
                </div>
                <div className="colourSwatches">
                  {COLOUR_SWATCHES.map((swatch) => {
                    const isActive = colour === swatch;
                    return (
                      <Button variant="contextual"
                        key={swatch}
                        type="button"
                        className={`colourSwatch ${isActive ? 'active' : ''}`}
                        style={{ '--swatch-colour': swatch }}
                        title={swatch}
                        onClick={() => changeColour(swatch)}
                        aria-pressed={isActive}
                      />
                    );
                  })}
                </div>
                <div className="colourSectionTitle">
                  {variables.getMessage(
                    'modals.main.settings.sections.background.colour.picker.controls_title',
                  ) || 'Fine tuning'}
                </div>
                <div className="colourPickerWrap">
                  <ColorPicker
                    value={colour}
                    onChange={changeColour}
                    hideEyeDrop={true}
                    hideColorGuide={true}
                    hidePresets={true}
                    hideInputs={true}
                    hideControls={true}
                    hideAdvancedSliders={true}
                    hideInputType={true}
                    hideColorTypeBtns={true}
                    hideGradientControls={true}
                    hideGradientType={true}
                    hideGradientAngle={true}
                    hideGradientStop={true}
                    height={160}
                    width={260}
                    className="colourPickerCompact"
                  />
                </div>
              </div>
            </div>
          </Action>
        </Row>
      )}
    </>
  );
};

export { ColourOptions as default, ColourOptions };
