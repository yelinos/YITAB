import { memo, useCallback, useState } from 'react';
import { toast } from 'react-toastify';
import variables from 'config/variables';

import EventBus from 'utils/eventbus';
import defaultSettings from 'utils/data/default_settings.json';
import { local as localStorage } from 'utils/storage';

import { Switch, Slider, Dropdown } from 'components/Form/Settings';
import { Row, Content, Action } from 'components/Layout/Settings';
import { Button } from 'components/Elements';

const ANIMATIONS_SECTION = 'modals.main.settings.sections.animations';

const getMessage = (key, fallback) => variables.getMessage(key) || fallback;
const isAnimationSetting = (key) =>
  key === 'animations' || key.startsWith('anim') || key.startsWith('animation');
const ANIMATION_DEFAULTS = defaultSettings.reduce((acc, setting) => {
  if (isAnimationSetting(setting.name)) {
    acc[setting.name] = setting.value;
  }
  return acc;
}, {});
const ANIMATION_DEFAULT_KEYS = new Set(Object.keys(ANIMATION_DEFAULTS));

const AnimationSectionTitle = ({ titleKey, fallback }) => (
  <div className="animations-section-title">
    {getMessage(titleKey, fallback)}
  </div>
);

const AnimationRow = ({
  titleKey,
  fallbackTitle,
  subtitleKey,
  fallbackSubtitle,
  toggleKey,
  styleKey,
  styleItems,
  styleDefault,
  final = false,
}) => (
  <Row final={final}>
    <Content
      title={getMessage(titleKey, fallbackTitle)}
      subtitle={subtitleKey ? getMessage(subtitleKey, fallbackSubtitle) : undefined}
    />
    <Action>
      {styleItems && (
        <Dropdown
          name={styleKey}
          category="animation"
          items={styleItems}
          defaultValue={styleDefault}
        />
      )}
      <Slider
        title={getMessage(`${ANIMATIONS_SECTION}.speed_label`, 'Speed')}
        name={`${toggleKey}Speed`}
        min={0.1}
        max={10}
        step={0.1}
        default="1"
        display="x"
        category="animation"
        compact={true}
      />
      <Switch name={toggleKey} category="animation" defaultValue={true} />
    </Action>
  </Row>
);

const AnimationGroup = ({ titleKey, fallback, variant, children }) => (
  <section className={`animations-group${variant ? ` is-${variant}` : ''}`}>
    <AnimationSectionTitle titleKey={titleKey} fallback={fallback} />
    <div className="animations-group-content">
      {children}
    </div>
  </section>
);



function AnimationsOptions() {
  const [resetTick, setResetTick] = useState(0);

  const handleResetAnimations = useCallback(() => {
    Object.entries(ANIMATION_DEFAULTS).forEach(([name, value]) => {
      localStorage.set(name, value);
    });

    localStorage.keys().forEach((key) => {
      if (isAnimationSetting(key) && !ANIMATION_DEFAULT_KEYS.has(key)) {
        localStorage.remove(key);
      }
    });

    EventBus.emitBuffered('refresh', 'animation');
    setResetTick((prev) => prev + 1);
    toast(getMessage(`${ANIMATIONS_SECTION}.reset_toast`, 'Animations restored to defaults'));
  }, []);
  const motionStyleItems = [
    { value: 'default', text: getMessage(`${ANIMATIONS_SECTION}.styles.motion.default`, 'Default') },
    { value: 'spring', text: getMessage(`${ANIMATIONS_SECTION}.styles.motion.spring`, 'Spring') },
    { value: 'smooth', text: getMessage(`${ANIMATIONS_SECTION}.styles.motion.smooth`, 'Smooth') },
    { value: 'snappy', text: getMessage(`${ANIMATIONS_SECTION}.styles.motion.snappy`, 'Snappy') },
    { value: 'linear', text: getMessage(`${ANIMATIONS_SECTION}.styles.motion.linear`, 'Linear') },
  ];

  const backgroundTransitionStyles = [
    { value: 'fade', text: getMessage(`${ANIMATIONS_SECTION}.styles.background_transition.fade`, 'Fade') },
    { value: 'zoom', text: getMessage(`${ANIMATIONS_SECTION}.styles.background_transition.zoom`, 'Soft zoom') },
    { value: 'slide', text: getMessage(`${ANIMATIONS_SECTION}.styles.background_transition.slide`, 'Slide') },
  ];

  const hoverStyles = [
    { value: 'tilt', text: getMessage(`${ANIMATIONS_SECTION}.styles.hover.tilt`, 'Tilt') },
    { value: 'pulse', text: getMessage(`${ANIMATIONS_SECTION}.styles.hover.pulse`, 'Pulse') },
    { value: 'spin', text: getMessage(`${ANIMATIONS_SECTION}.styles.hover.spin`, 'Spin') },
  ];

  const rippleStyles = [
    { value: 'ripple', text: getMessage(`${ANIMATIONS_SECTION}.styles.ripple.ripple`, 'Ripple') },
    { value: 'flash', text: getMessage(`${ANIMATIONS_SECTION}.styles.ripple.flash`, 'Flash') },
    { value: 'ring', text: getMessage(`${ANIMATIONS_SECTION}.styles.ripple.ring`, 'Ring') },
  ];

  const bounceStyles = [
    { value: 'bounce', text: getMessage(`${ANIMATIONS_SECTION}.styles.bounce.bounce`, 'Bounce') },
    { value: 'squeeze', text: getMessage(`${ANIMATIONS_SECTION}.styles.bounce.squeeze`, 'Squeeze') },
    { value: 'twist', text: getMessage(`${ANIMATIONS_SECTION}.styles.bounce.twist`, 'Twist') },
  ];

  const clearStyles = [
    { value: 'smash', text: getMessage(`${ANIMATIONS_SECTION}.styles.clear.smash`, 'Smash') },
    { value: 'shrink', text: getMessage(`${ANIMATIONS_SECTION}.styles.clear.shrink`, 'Shrink') },
    { value: 'fade', text: getMessage(`${ANIMATIONS_SECTION}.styles.clear.fade`, 'Fade') },
  ];

  const dropdownStyles = [
    { value: 'auto', text: getMessage(`${ANIMATIONS_SECTION}.styles.dropdown.auto`, 'Auto') },
    { value: 'pop', text: getMessage(`${ANIMATIONS_SECTION}.styles.dropdown.pop`, 'Pop') },
    { value: 'fade', text: getMessage(`${ANIMATIONS_SECTION}.styles.dropdown.fade`, 'Fade') },
    { value: 'slide', text: getMessage(`${ANIMATIONS_SECTION}.styles.dropdown.slide`, 'Slide') },
  ];

  const uploadEnterStyles = [
    { value: 'pop', text: getMessage(`${ANIMATIONS_SECTION}.styles.upload_enter.pop`, 'Pop') },
    { value: 'slide', text: getMessage(`${ANIMATIONS_SECTION}.styles.upload_enter.slide`, 'Slide up') },
    { value: 'scale', text: getMessage(`${ANIMATIONS_SECTION}.styles.upload_enter.scale`, 'Scale in') },
  ];

  const tooltipStyles = [
    { value: 'float', text: getMessage(`${ANIMATIONS_SECTION}.styles.tooltip.float`, 'Float') },
    { value: 'fade', text: getMessage(`${ANIMATIONS_SECTION}.styles.tooltip.fade`, 'Fade') },
    { value: 'scale', text: getMessage(`${ANIMATIONS_SECTION}.styles.tooltip.scale`, 'Scale') },
  ];

  return (
    <div className="animations-page" key={resetTick}>
      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.global`}
        fallback="Global"
        variant="global"
      >
        {/* Global toggle doesn't need a speed slider, it controls everything */}
        <Row>
          <Content
            title={getMessage(`${ANIMATIONS_SECTION}.enable_title`, "Enable animations")}
            subtitle={getMessage(`${ANIMATIONS_SECTION}.enable_subtitle`, "Control all animations and transitions on the new tab")}
          />
          <Action>
            <Switch name="animations" category="animation" defaultValue={true} />
          </Action>
        </Row>

        <Row>
          <Content
            title={getMessage(`${ANIMATIONS_SECTION}.style_title`, "Motion style")}
            subtitle={getMessage(`${ANIMATIONS_SECTION}.style_subtitle`, "Adjust easing for interactive animations")}
          />
          <Action>
            <Dropdown
              name="animationStyle"
              category="animation"
              items={motionStyleItems}
              defaultValue="default"
            />
          </Action>
        </Row>

        <Row final={true}>
          <Content
            title={getMessage(`${ANIMATIONS_SECTION}.reset_title`, "Restore defaults")}
            subtitle={getMessage(
              `${ANIMATIONS_SECTION}.reset_subtitle`,
              "Clear all custom animation settings and restore defaults",
            )}
          />
          <Action>
            <Button
              type="secondary"
              label={getMessage(`${ANIMATIONS_SECTION}.reset_action`, "Restore defaults")}
              onClick={handleResetAnimations}
            />
          </Action>
        </Row>
      </AnimationGroup>

      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.background`}
        fallback="Background"
        variant="background"
      >
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.background_transition`}
          fallbackTitle="Background transition"
          styleKey="animBackgroundTransitionStyle"
          styleItems={backgroundTransitionStyles}
          styleDefault="fade"
          toggleKey="animBackgroundTransition"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.background_filter`}
          fallbackTitle="Background filter transition"
          toggleKey="animBackgroundFilterTransition"
        />
      </AnimationGroup>

      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.search_interactions`}
        fallback="Search interactions"
        variant="interactions"
      >
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_hover`}
          fallbackTitle="Search button hover"
          styleKey="animSearchHoverStyle"
          styleItems={hoverStyles}
          styleDefault="tilt"
          toggleKey="animSearchHover"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_ripple`}
          fallbackTitle="Search button ripple"
          styleKey="animSearchRippleStyle"
          styleItems={rippleStyles}
          styleDefault="ripple"
          toggleKey="animSearchRipple"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_bounce`}
          fallbackTitle="Search button bounce"
          styleKey="animSearchBounceStyle"
          styleItems={bounceStyles}
          styleDefault="bounce"
          toggleKey="animSearchBounce"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_clear`}
          fallbackTitle="Clear button animation"
          styleKey="animSearchClearStyle"
          styleItems={clearStyles}
          styleDefault="smash"
          toggleKey="animSearchClear"
        />
      </AnimationGroup>

      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.search_dropdowns`}
        fallback="Search dropdowns"
        variant="dropdowns"
      >
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_engine_dropdown`}
          fallbackTitle="Search engine dropdown"
          toggleKey="animSearchEngineDropdown"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_toolbar_dropdown`}
          fallbackTitle="Size panel dropdown"
          toggleKey="animSearchToolbarDropdown"
        />
        {/* Dropdown style is a special case, it applies to both but doesn't have its own toggle/speed effectively, or shares one? */}
        {/* For simplicity we keep it as a setting without speed, or maybe rely on the individual dropdown speeds */}
        <Row>
          <Content
            title={getMessage(`${ANIMATIONS_SECTION}.controls.search_dropdown_style`, "Dropdown animation style")}
          />
          <Action>
            <Dropdown
              name="animSearchDropdownStyle"
              category="animation"
              items={dropdownStyles}
              defaultValue="auto"
            />
          </Action>
        </Row>
      </AnimationGroup>

      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.search_upload`}
        fallback="Image search upload"
        variant="upload"
      >
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_enter`}
          fallbackTitle="Upload button entrance"
          styleKey="animSearchUploadFadeStyle"
          styleItems={uploadEnterStyles}
          styleDefault="pop"
          toggleKey="animSearchUploadFade"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_pulse`}
          fallbackTitle="Upload button pulse"
          toggleKey="animSearchUploadPulse"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_spin`}
          fallbackTitle="Upload icon spin"
          toggleKey="animSearchUploadSpin"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_preview_enter`}
          fallbackTitle="Upload preview entrance"
          toggleKey="animSearchUploadPreviewEnter"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_preview_image`}
          fallbackTitle="Preview image pulse"
          toggleKey="animSearchUploadPreviewImage"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_preview_overlay`}
          fallbackTitle="Preview overlay pulse"
          toggleKey="animSearchUploadPreviewOverlay"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.search_upload_preview_shine`}
          fallbackTitle="Preview shine sweep"
          toggleKey="animSearchUploadPreviewShine"
        />
      </AnimationGroup>

      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.search_presets`}
        fallback="Search animation"
        variant="presets"
      >
        {/* 
            Shared base animations used across search presets.
         */}
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.preset_default_float`}
          fallbackTitle="Base idle float"
          toggleKey="animPresetFloatIdle"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.preset_default_type_select`}
          fallbackTitle="Base type select"
          toggleKey="animPresetDefaultTypeSelect"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.preset_default_type_glow`}
          fallbackTitle="Base type glow"
          toggleKey="animPresetDefaultTypeGlow"
        />
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.preset_default_indicator`}
          fallbackTitle="Base indicator"
          toggleKey="animPresetDefaultIndicator"
        />
      </AnimationGroup>

      <AnimationGroup
        titleKey={`${ANIMATIONS_SECTION}.groups.tooltip`}
        fallback="Tooltips"
        variant="tooltip"
      >
        <AnimationRow
          titleKey={`${ANIMATIONS_SECTION}.controls.tooltip`}
          fallbackTitle="Tooltip animation"
          styleKey="animTooltipStyle"
          styleItems={tooltipStyles}
          styleDefault="float"
          toggleKey="animTooltip"
          final={true}
        />
      </AnimationGroup>
    </div>
  );
}

const MemoizedAnimationsOptions = memo(AnimationsOptions);
export { MemoizedAnimationsOptions as default, MemoizedAnimationsOptions as AnimationsOptions };
