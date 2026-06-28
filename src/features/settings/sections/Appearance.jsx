import { memo, useEffect, useState } from 'react';

import variables from 'config/variables';

import { Dropdown, Slider, Switch } from 'components/Form/Settings';
import { Header, Row, Content, Action } from 'components/Layout/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';
import values from 'utils/data/slider_values.json';
import { local as localStorage } from 'utils/storage';

const FONT_SECTION = 'modals.main.settings.sections.appearance.font';

const ENGLISH_FONTS = [
  { value: 'system', text: variables.getMessage(`${FONT_SECTION}.system_default`) },
  { value: 'Lexend Deca', text: 'Lexend Deca' },
  { value: 'Montserrat', text: 'Montserrat' },
  { value: 'Arial', text: 'Arial' },
  { value: 'Helvetica', text: 'Helvetica' },
  { value: 'Georgia', text: 'Georgia' },
  { value: 'Times New Roman', text: 'Times New Roman' },
];

const CHINESE_FONTS = [
  { value: 'system', text: variables.getMessage(`${FONT_SECTION}.system_default`) },
  { value: 'KaiTi', text: variables.getMessage(`${FONT_SECTION}.chinese_fonts.KaiTi`) },
  { value: 'STKaiti', text: variables.getMessage(`${FONT_SECTION}.chinese_fonts.STKaiti`) },
  { value: 'SimSun', text: variables.getMessage(`${FONT_SECTION}.chinese_fonts.SimSun`) },
  { value: 'Microsoft YaHei', text: variables.getMessage(`${FONT_SECTION}.chinese_fonts.Microsoft_YaHei`) },
  { value: 'PingFang SC', text: variables.getMessage(`${FONT_SECTION}.chinese_fonts.PingFang_SC`) },
  { value: 'Noto Serif SC', text: variables.getMessage(`${FONT_SECTION}.chinese_fonts.Noto_Serif_SC`) },
];
const SCREEN_SCALE_MIN = 50;
const SCREEN_SCALE_MAX = 200;
const SETTINGS_SCALE_MIN = 80;
const SETTINGS_SCALE_MAX = 130;
const SCALE_STEP = 1;
const SCREEN_SCALE_MARKS = values.zoom.filter(
  (mark) => mark.value >= SCREEN_SCALE_MIN && mark.value <= SCREEN_SCALE_MAX,
);
const buildScaleMarks = (min, max) => {
  const marks = [];
  const addMark = (value, label) => {
    if (marks.some((mark) => mark.value === value)) {
      return;
    }
    marks.push({ value, label });
  };
  addMark(min, `${min / 100}x`);
  if (min < 100 && max > 100) {
    addMark(100, '1x');
  }
  addMark(max, `${max / 100}x`);
  return marks;
};
const SETTINGS_SCALE_MARKS = buildScaleMarks(SETTINGS_SCALE_MIN, SETTINGS_SCALE_MAX);
const LIGHT_UNSUPPORTED_CHINESE_FONTS = new Set(['KaiTi']);

const FontOptions = ({ final = false }) => {
  const fontWeight = 'modals.main.settings.sections.appearance.font.weight';
  const [chineseFont, setChineseFont] = useState(
    () => localStorage.get('fontChinese') || 'system',
  );
  const [weightKey, setWeightKey] = useState(0);
  const supportsLightWeight = !LIGHT_UNSUPPORTED_CHINESE_FONTS.has(chineseFont);
  const weightItems = [
    {
      value: '300',
      text: variables.getMessage(fontWeight + '.light'),
    },
    {
      value: '400',
      text: variables.getMessage(fontWeight + '.normal'),
    },
    {
      value: '700',
      text: variables.getMessage(fontWeight + '.semi_bold'),
    },
  ];
  const weightOptions = supportsLightWeight
    ? weightItems
    : weightItems.filter((item) => item.value !== '300');

  useEffect(() => {
    if (supportsLightWeight) {
      return;
    }

    if (localStorage.get('fontweight') === '300') {
      localStorage.set('fontweight', '400');
      EventBus.emitBuffered('refresh', 'other');
      setWeightKey((value) => value + 1);
    }
  }, [supportsLightWeight]);

  return (
    <Row final={final}>
      <Content
        title={variables.getMessage('modals.main.settings.sections.appearance.font.title')}
        subtitle={variables.getMessage(
          'modals.main.settings.sections.appearance.font.description',
        )}
      />
      <Action>
        <Dropdown
          label={variables.getMessage('modals.main.settings.sections.appearance.font.english')}
          name="fontEnglish"
          category="other"
          items={ENGLISH_FONTS}
        />
        <Dropdown
          label={variables.getMessage('modals.main.settings.sections.appearance.font.chinese')}
          name="fontChinese"
          category="other"
          items={CHINESE_FONTS}
          onChange={setChineseFont}
        />
        <Dropdown
          key={`fontweight-${chineseFont}-${weightKey}`}
          label={variables.getMessage(
            'modals.main.settings.sections.appearance.font.weight.title',
          )}
          name="fontweight"
          category="other"
          items={weightOptions}
        />
        <Switch
          name="fontItalic"
          text={variables.getMessage(
            'modals.main.settings.sections.appearance.font.style.italic',
          )}
          category="other"
        />
      </Action>
    </Row>
  );
};

const ScaleOptions = ({ final = false }) => (
  <Row final={final} className="settings-row-scale">
    <Action>
      <div className="scale-sliders">
        <span className="scale-sliders-title">
          {variables.getMessage('modals.main.settings.sections.appearance.scale.title')}
        </span>
        <Slider
          title={variables.getMessage('modals.main.settings.sections.appearance.scale.main')}
          name="screenScale"
          min={SCREEN_SCALE_MIN}
          max={SCREEN_SCALE_MAX}
          step={SCALE_STEP}
          default="100"
          marks={SCREEN_SCALE_MARKS}
          category="scale"
          compact={true}
        />
        <Slider
          title={variables.getMessage('modals.main.settings.sections.appearance.scale.settings')}
          name="settingsScale"
          min={SETTINGS_SCALE_MIN}
          max={SETTINGS_SCALE_MAX}
          step={SCALE_STEP}
          default="100"
          marks={SETTINGS_SCALE_MARKS}
          category="scale"
          compact={true}
        />
      </div>
    </Action>
  </Row>
);

const BackgroundEntry = ({ onOpenBackground = () => {}, final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage('modals.main.settings.sections.background.manage_title')}
      subtitle={variables.getMessage('modals.main.settings.sections.background.manage_subtitle')}
    />
    <Action>
      <Button
        type="settings"
        label={variables.getMessage('modals.main.settings.sections.background.manage_action')}
        onClick={onOpenBackground}
      />
    </Action>
  </Row>
);

function AppearanceOptions({ focus = null, showHeader = true, onOpenBackground = () => {} }) {
  return (
    <>
      {showHeader ? (
        <Header
          title={variables.getMessage('modals.main.settings.sections.appearance.title')}
          report={false}
        />
      ) : null}
      <FontOptions />
      <ScaleOptions />
      <BackgroundEntry onOpenBackground={onOpenBackground} final={true} />
    </>
  );
}

const MemoizedAppearanceOptions = memo(AppearanceOptions);
export { MemoizedAppearanceOptions as default, MemoizedAppearanceOptions as AppearanceOptions };
