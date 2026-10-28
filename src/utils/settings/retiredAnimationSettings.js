const RETIRED_TOGGLES = [
  'animations', 'animBackgroundTransition', 'animBackgroundFilterTransition', 'animSearchHover',
  'animSearchRipple', 'animSearchBounce', 'animSearchClear', 'animSearchEngineDropdown',
  'animSearchToolbarDropdown', 'animSearchUploadFade', 'animSearchUploadPulse',
  'animSearchUploadSpin', 'animSearchUploadPreviewEnter', 'animSearchUploadPreviewImage',
  'animSearchUploadPreviewOverlay', 'animSearchUploadPreviewShine', 'animPresetFloatIdle',
  'animPresetDefaultTypeSelect', 'animPresetDefaultTypeGlow', 'animPresetDefaultIndicator',
  'animPresetGeometricScan', 'animPresetGeometricTypeGlitch', 'animPresetGeometricTypeBorder',
  'animPresetGeometricIndicatorScan', 'animPresetAuroraGlow', 'animPresetAuroraFlow',
  'animPresetAuroraStar', 'animPresetAuroraTypeFloat', 'animPresetAuroraTypeStar',
  'animPresetAuroraIndicator', 'animPresetAuroraIconFloat', 'animPresetAuroraDropdownGlow',
  'animPresetAuroraIconGlow', 'animPresetNeonPulse', 'animPresetNeonOuterPulse',
  'animPresetNeonBlink', 'animPresetNeonTypeFlicker', 'animPresetNeonTypeSelect',
  'animPresetNeonTypeBorderPulse', 'animPresetNeonIndicatorFlow', 'animPresetNeonIconPulse',
  'animPresetNeonDropdownPulse', 'animPresetNeonIconFlicker', 'animPresetCandyFloat',
  'animPresetCandyBounceLeft', 'animPresetCandyBounceRight', 'animPresetCandyGradient',
  'animPresetCandyIconSpin', 'animPresetCandyTypeSelect', 'animPresetCandyTypeHeart',
  'animPresetCandyIndicatorBubble', 'animPresetCandyDropdownBounce',
  'animPresetMinimalTypeSelect', 'animPresetMinimalIndicatorSlide', 'animTooltip',
];

const RETIRED_STYLES = [
  'animationStyle', 'animBackgroundTransitionStyle', 'animSearchHoverStyle',
  'animSearchRippleStyle', 'animSearchBounceStyle', 'animSearchClearStyle',
  'animSearchDropdownStyle', 'animSearchUploadFadeStyle', 'animTooltipStyle', 'searchAnimation',
];

// 只用于清理旧版本和读取旧备份，不再注册为可用设置。
const RETIRED_KEYS = new Set([
  ...RETIRED_TOGGLES,
  ...RETIRED_TOGGLES.filter((key) => key !== 'animations').map((key) => `${key}Speed`),
  ...RETIRED_STYLES,
  'animationSpeed',
]);

export const isRetiredAnimationSetting = (key) => RETIRED_KEYS.has(key);

export const removeRetiredAnimationSettings = (storage) => {
  storage.keys().forEach((key) => {
    if (isRetiredAnimationSetting(key)) storage.remove(key);
  });
};
