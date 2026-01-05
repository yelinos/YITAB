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
    id: 'mist-paper',
    nameKey: 'modals.main.settings.sections.presets.builtins.mist',
    descriptionKey: 'modals.main.settings.sections.presets.builtins.mist_desc',
    tokens: {
      accent: '#c58c4a',
      panelBg: '#f6efe6',
      cardBg: '#ffffff',
      divider: '#eadfce',
      textColor: '#3b2b1f',
      mutedColor: '#7a624f',
      radius: 20,
      shadow: 50,
      overlayStart: '#dbcbbd',
      overlayEnd: '#4b3828',
      overlayStrength: 38,
      searchStyle: 'solid',
    },
    preview: {
      background: 'linear-gradient(135deg, #f3e7d7, #c58c4a)',
      accent: '#c58c4a',
    },
  },
  {
    id: 'jade-glass',
    nameKey: 'modals.main.settings.sections.presets.builtins.jade',
    descriptionKey: 'modals.main.settings.sections.presets.builtins.jade_desc',
    tokens: {
      accent: '#3dd7c5',
      panelBg: '#eff7f6',
      cardBg: '#ffffff',
      divider: '#d7ebe8',
      textColor: '#1b2b2b',
      mutedColor: '#4f6d6a',
      radius: 18,
      shadow: 38,
      overlayStart: '#b0e3dd',
      overlayEnd: '#0f3d40',
      overlayStrength: 32,
      searchStyle: 'glass',
    },
    preview: {
      background: 'linear-gradient(135deg, #c7f0ea, #2dd4bf)',
      accent: '#2dd4bf',
    },
  },
  {
    id: 'obsidian-night',
    nameKey: 'modals.main.settings.sections.presets.builtins.obsidian',
    descriptionKey: 'modals.main.settings.sections.presets.builtins.obsidian_desc',
    tokens: {
      accent: '#7dd3fc',
      panelBg: '#0f172a',
      cardBg: '#111c2b',
      divider: '#1f2a3a',
      textColor: '#e2e8f0',
      mutedColor: '#94a3b8',
      radius: 16,
      shadow: 70,
      overlayStart: '#0b1324',
      overlayEnd: '#020617',
      overlayStrength: 55,
      searchStyle: 'dark',
    },
    preview: {
      background: 'linear-gradient(135deg, #0f172a, #1f2937)',
      accent: '#7dd3fc',
    },
  },
  {
    id: 'coral-morning',
    nameKey: 'modals.main.settings.sections.presets.builtins.coral',
    descriptionKey: 'modals.main.settings.sections.presets.builtins.coral_desc',
    tokens: {
      accent: '#ff6b6b',
      panelBg: '#fff4f0',
      cardBg: '#ffffff',
      divider: '#f2d6cf',
      textColor: '#37201c',
      mutedColor: '#7b4f46',
      radius: 22,
      shadow: 55,
      overlayStart: '#ffd5c8',
      overlayEnd: '#ff6b6b',
      overlayStrength: 30,
      searchStyle: 'outline',
    },
    preview: {
      background: 'linear-gradient(135deg, #ffe0d6, #ff6b6b)',
      accent: '#ff6b6b',
    },
  },
];

export const SEARCH_STYLE_OPTIONS = [
  { value: 'glass', labelKey: 'modals.main.settings.sections.presets.editor.search_style_glass' },
  { value: 'solid', labelKey: 'modals.main.settings.sections.presets.editor.search_style_solid' },
  { value: 'outline', labelKey: 'modals.main.settings.sections.presets.editor.search_style_outline' },
  { value: 'dark', labelKey: 'modals.main.settings.sections.presets.editor.search_style_dark' },
];

