import endfieldBase from './endfield/base.css?raw';
import endfieldModalShell from './endfield/modal-shell.css?raw';
import endfieldControls from './endfield/controls.css?raw';
import endfieldSearchToolbar from './endfield/search-toolbar.css?raw';
import endfieldBackgroundOptions from './endfield/background-options.css?raw';
import endfieldIconsDesktop from './endfield/icons-desktop.css?raw';
import endfieldWidgetsDetail from './endfield/widgets-detail.css?raw';
import endfieldSettingsTopbar from './endfield/settings-topbar.css?raw';
import endfieldSearchPresetLock from './endfield/search-preset-lock.css?raw';
import endfieldSearchbarCore from './endfield/searchbar-core.css?raw';
import endfieldSearchbarAux from './endfield/searchbar-aux.css?raw';
import endfieldPreviewAlign from './endfield/preview-align.css?raw';
import endfieldSettingsRefine from './endfield/settings-refine.css?raw';

// 顺序不可调换:后段依赖前段的 cascade 覆盖
// (搜索栏 v2 必须在 search-preset-lock 之后;settings-refine 必须在最末)
const endfieldCss = [
  endfieldBase,
  endfieldModalShell,
  endfieldControls,
  endfieldSearchToolbar,
  endfieldBackgroundOptions,
  endfieldIconsDesktop,
  endfieldWidgetsDetail,
  endfieldSettingsTopbar,
  endfieldSearchPresetLock,
  endfieldSearchbarCore,
  endfieldSearchbarAux,
  endfieldPreviewAlign,
  endfieldSettingsRefine,
].join('');

export const PRESET_STORAGE_KEY = 'stylePresets';
export const ACTIVE_PRESET_KEY = 'stylePresetActive';
export const FILE_INPUT_ID = 'style-presets-input';

export const DEFAULT_TOKENS = {
  accent: '#5b7cfa',
  panelBg: '#f6f5f2',
  cardBg: '#ffffff',
  divider: '#e5e5e5',
  textColor: '#1f1f1f',
  mutedColor: '#6c6c6c',
  radius: 18,
  shadow: 45,
  overlayStart: '#64748b',
  overlayEnd: '#0f172a',
  overlayStrength: 40,
  searchStyle: 'glass',
};

export const BUILTIN_PRESETS = [
  {
    id: 'default',
    nameKey: 'modals.main.settings.sections.presets.builtins.default',
    descriptionKey: 'modals.main.settings.sections.presets.builtins.default_desc',
    tokens: null,
    preview: {
      background: 'linear-gradient(135deg, #f1f3f6, #e5e7eb)',
      accent: '#94a3b8',
    },
  },
  {
    id: 'endfield',
    nameKey: 'modals.main.settings.sections.presets.builtins.endfield',
    descriptionKey: 'modals.main.settings.sections.presets.builtins.endfield_desc',
    tokens: null,
    rawCss: endfieldCss,
    preview: {
      background: 'linear-gradient(135deg, #f5efe2 0%, #e8ddc6 55%, #f26419 100%)',
      accent: '#f26419',
    },
  },
];

export const SEARCH_STYLE_OPTIONS = [
  { value: 'glass', labelKey: 'modals.main.settings.sections.presets.editor.search_style_glass' },
  { value: 'solid', labelKey: 'modals.main.settings.sections.presets.editor.search_style_solid' },
  { value: 'outline', labelKey: 'modals.main.settings.sections.presets.editor.search_style_outline' },
  { value: 'dark', labelKey: 'modals.main.settings.sections.presets.editor.search_style_dark' },
];

