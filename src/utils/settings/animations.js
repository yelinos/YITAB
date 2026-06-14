import { setVarIfChanged } from './domUtils';
import { settingsStorage } from './settingsStorage';
import { parseBool, parseNumber } from './normalize';

const ANIM_KEYS = [
  'animations', 'animationSpeed', 'animationStyle',
  'animSearchHover', 'animSearchHoverStyle', 'animSearchHoverSpeed',
  'animSearchRipple', 'animSearchRippleStyle', 'animSearchRippleSpeed',
  'animSearchBounce', 'animSearchBounceStyle', 'animSearchBounceSpeed',
  'animSearchClear', 'animSearchClearStyle', 'animSearchClearSpeed',
  'animSearchUploadFade', 'animSearchUploadFadeStyle', 'animSearchUploadFadeSpeed',
  'animSearchUploadPulse', 'animSearchUploadPulseSpeed',
  'animSearchUploadSpin', 'animSearchUploadSpinSpeed',
  'animSearchUploadPreviewEnter', 'animSearchUploadPreviewEnterSpeed',
  'animSearchUploadPreviewImage', 'animSearchUploadPreviewImageSpeed',
  'animSearchUploadPreviewOverlay', 'animSearchUploadPreviewOverlaySpeed',
  'animSearchUploadPreviewShine', 'animSearchUploadPreviewShineSpeed',
  'animSearchDropdownStyle', 'animSearchEngineDropdown', 'animSearchEngineDropdownSpeed',
  'animSearchToolbarDropdown', 'animSearchToolbarDropdownSpeed',
  'animPresetFloatIdle', 'animPresetFloatIdleSpeed',
  'animPresetDefaultTypeSelect', 'animPresetDefaultTypeSelectSpeed',
  'animPresetDefaultTypeGlow', 'animPresetDefaultTypeGlowSpeed',
  'animPresetDefaultIndicator', 'animPresetDefaultIndicatorSpeed',
  'animTooltip', 'animTooltipStyle', 'animTooltipSpeed',
  'animBackgroundFilterTransition', 'animBackgroundFilterTransitionSpeed',
];

const readAnimCache = () => {
  const cache = Object.create(null);
  for (let i = 0; i < ANIM_KEYS.length; i++) {
    cache[ANIM_KEYS[i]] = settingsStorage.get(ANIM_KEYS[i]);
  }
  return cache;
};

let lastAnimationVars = Object.create(null);

export function applyAnimationSettings() {
  if (typeof document === 'undefined') {
    return;
  }

  const anim = readAnimCache();

  if (anim.animations === 'false') {
    document.body.classList.add('no-animations');
  } else {
    document.body.classList.remove('no-animations');
  }

  const root = document.documentElement;
  const setVar = (name, value) => {
    const next = String(value);
    if (lastAnimationVars[name] === next) {
      return;
    }
    lastAnimationVars[name] = next;
    root.style.setProperty(name, next);
  };
  const removeVar = (name) => {
    if (!(name in lastAnimationVars) && root.style.getPropertyValue(name) === '') {
      return;
    }
    delete lastAnimationVars[name];
    root.style.removeProperty(name);
  };
  const getBool = (key, fallback = true) => parseBool(anim[key], fallback);
  const getString = (key, fallback) => {
    const raw = anim[key];
    return raw === null ? fallback : raw;
  };
  const getNumber = (key, fallback, min = 0.1, max = 5) =>
    parseNumber(anim[key], fallback, min, max);

  const globalEnabled = anim.animations !== 'false';
  const globalSpeed = getNumber('animationSpeed', 1, 0.5, 2);

  // Ensure global speed is saved correctly if malformed
  if (anim.animationSpeed !== String(globalSpeed)) {
    settingsStorage.set('animationSpeed', String(globalSpeed));
  }
  setVar('--anim-speed-scale', String(globalSpeed));

  const calculateDuration = (seconds, localSpeedKey) => {
    const localSpeed = getNumber(localSpeedKey + 'Speed', 1, 0.1, 10);
    const totalSpeed = globalSpeed * localSpeed;
    const safeSpeed = totalSpeed <= 0 ? 0.001 : totalSpeed;
    return `${(seconds / safeSpeed).toFixed(3)}s`;
  };

  const motionStyle = getString('animationStyle', 'default');
  const motionProfiles = {
    spring: {
      interaction: 'cubic-bezier(0.2, 0.0, 0.2, 1.0)',
      entrance: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      ambient: 'ease-in-out',
      linear: 'linear',
    },
    smooth: {
      interaction: 'cubic-bezier(0.4, 0.0, 0.2, 1.0)',
      entrance: 'ease-out',
      ambient: 'ease-in-out',
      linear: 'linear',
    },
    snappy: {
      interaction: 'cubic-bezier(0.4, 0.0, 0.1, 1.0)',
      entrance: 'cubic-bezier(0.2, 0.0, 0.2, 1.0)',
      ambient: 'ease-in-out',
      linear: 'linear',
    },
    linear: {
      interaction: 'linear',
      entrance: 'linear',
      ambient: 'linear',
      linear: 'linear',
    },
  };

  if (motionStyle === 'default') {
    ['--anim-ease-interaction', '--anim-ease-entrance', '--anim-ease-ambient', '--anim-ease-linear']
      .forEach(removeVar);
  } else {
    const profile = motionProfiles[motionStyle] || motionProfiles.spring;
    setVar('--anim-ease-interaction', profile.interaction);
    setVar('--anim-ease-entrance', profile.entrance);
    setVar('--anim-ease-ambient', profile.ambient);
    setVar('--anim-ease-linear', profile.linear);
  }

  const applySimpleAnim = (key, cssVarName, keyframeName, defaultDuration) => {
    const enabled = globalEnabled && getBool(key, true);
    const duration = calculateDuration(defaultDuration, key);
    setVar(cssVarName + '-name', enabled ? keyframeName : 'none');
    setVar(cssVarName + '-duration', duration);
  };

  const applyStyledAnim = (key, cssVarName, styleKey, stylesMap, defaultStyle, defaultDuration) => {
    const enabled = globalEnabled && getBool(key, true);
    const selectedStyle = getString(styleKey, defaultStyle);
    const keyframeName = stylesMap[selectedStyle] || stylesMap[defaultStyle] || 'none';
    const duration = calculateDuration(defaultDuration, key);
    setVar(cssVarName + '-name', enabled ? keyframeName : 'none');
    setVar(cssVarName + '-duration', duration);
  };

  // 1. Search Interactions
  const hoverStyles = { tilt: 'searchHover', pulse: 'searchHoverPulse', spin: 'searchHoverSpin' };
  applyStyledAnim('animSearchHover', '--anim-search-hover', 'animSearchHoverStyle', hoverStyles, 'tilt', 0.8);

  const rippleStyles = { ripple: 'searchRipple', flash: 'searchRippleFlash', ring: 'searchRippleRing' };
  applyStyledAnim('animSearchRipple', '--anim-search-ripple', 'animSearchRippleStyle', rippleStyles, 'ripple', 0.4);

  const bounceStyles = { bounce: 'searchBounce', squeeze: 'searchBounceSqueeze', twist: 'searchBounceTwist' };
  applyStyledAnim('animSearchBounce', '--anim-search-bounce', 'animSearchBounceStyle', bounceStyles, 'bounce', 0.4);

  const clearStyles = { smash: 'clearSmash', shrink: 'clearShrink', fade: 'clearFade' };
  applyStyledAnim('animSearchClear', '--anim-search-clear', 'animSearchClearStyle', clearStyles, 'smash', 0.4);

  // 2. Search Upload
  const uploadFadeStyles = { pop: 'harmonyFadeIn', slide: 'harmonyFadeInSlide', scale: 'harmonyFadeInScale' };
  applyStyledAnim('animSearchUploadFade', '--anim-search-upload-fade', 'animSearchUploadFadeStyle', uploadFadeStyles, 'pop', 0.5);

  applySimpleAnim('animSearchUploadPulse', '--anim-search-upload-pulse', 'harmonyPulse', 1.2);
  applySimpleAnim('animSearchUploadSpin', '--anim-search-upload-spin', 'harmonySpin', 1.0);
  applySimpleAnim('animSearchUploadPreviewEnter', '--anim-search-upload-preview-enter', 'harmonyPreviewEnter', 0.5);

  const previewEnterDuration = calculateDuration(0.5, 'animSearchUploadPreviewEnter');
  setVar('--anim-search-upload-preview-enter-bottom-name', (globalEnabled && getBool('animSearchUploadPreviewEnter', true)) ? 'harmonyPreviewEnterBottom' : 'none');
  setVar('--anim-search-upload-preview-enter-bottom-duration', previewEnterDuration);

  applySimpleAnim('animSearchUploadPreviewImage', '--anim-search-upload-preview-image', 'harmonyImagePulse', 1.5);
  applySimpleAnim('animSearchUploadPreviewOverlay', '--anim-search-upload-preview-overlay', 'harmonyOverlayPulse', 1.5);
  applySimpleAnim('animSearchUploadPreviewShine', '--anim-search-upload-preview-shine', 'harmonyShineLoop', 1.8);

  // 3. Search Dropdowns
  const dropdownStyles = { pop: 'popIn', fade: 'dropdownFadeIn', slide: 'dropdownSlideIn' };
  const ddStyle = getString('animSearchDropdownStyle', 'auto');
  const ddTargetStyle = ddStyle === 'auto' ? null : (dropdownStyles[ddStyle] || 'popIn');

  const engineDdName = ddTargetStyle || 'popIn';
  applySimpleAnim('animSearchEngineDropdown', '--anim-search-engine-dropdown', engineDdName, 0.3);

  const toolbarDdName = ddTargetStyle || 'dropdownFadeIn';
  applySimpleAnim('animSearchToolbarDropdown', '--anim-search-toolbar-dropdown', toolbarDdName, 0.2);

  // 4. Preset base (shared) animations
  applySimpleAnim('animPresetFloatIdle', '--anim-preset-float', 'presetFloatIdle', 6.0);
  applySimpleAnim('animPresetDefaultTypeSelect', '--anim-default-type-select', 'defaultTypeSelect', 0.5);
  applySimpleAnim('animPresetDefaultTypeGlow', '--anim-default-type-glow', 'defaultTypeGlow', 2.0);
  applySimpleAnim('animPresetDefaultIndicator', '--anim-default-indicator-expand', 'defaultIndicatorExpand', 0.4);

  // 5. Tooltip
  const tooltipStyles = { float: 'floating', fade: 'tooltipFade', scale: 'tooltipScale' };
  applyStyledAnim('animTooltip', '--anim-tooltip', 'animTooltipStyle', tooltipStyles, 'float', 0.3);

  // 6. Background Transitions (Global)
  const filterTransitionsEnabled = globalEnabled && getBool('animBackgroundFilterTransition', true);
  setVar('--anim-bg-filter-duration', filterTransitionsEnabled ? calculateDuration(0.3, 'animBackgroundFilterTransition') : '0s');
}
