import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  MdAdd,
  MdCheck,
  MdContentCopy,
  MdDelete,
  MdDownload,
  MdEdit,
  MdUpload,
} from 'react-icons/md';

import variables from 'config/variables';
import EventBus from 'utils/eventbus';
import { saveFile } from 'utils/saveFile';
import { Header } from 'components/Layout/Settings';
import { Button } from 'components/Elements';
import { FileUpload } from 'components/Form/Settings';

const PRESET_STORAGE_KEY = 'stylePresets';
const ACTIVE_PRESET_KEY = 'stylePresetActive';
const FILE_INPUT_ID = 'style-presets-input';

const DEFAULT_TOKENS = {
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

const BUILTIN_PRESETS = [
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

const SEARCH_STYLE_OPTIONS = [
  { value: 'glass', labelKey: 'modals.main.settings.sections.presets.editor.search_style_glass' },
  { value: 'solid', labelKey: 'modals.main.settings.sections.presets.editor.search_style_solid' },
  { value: 'outline', labelKey: 'modals.main.settings.sections.presets.editor.search_style_outline' },
  { value: 'dark', labelKey: 'modals.main.settings.sections.presets.editor.search_style_dark' },
];

const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
};

const normalizeHex = (value, fallback) => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#([0-9a-fA-F]{3}){1,2}$/.test(trimmed)) {
    return trimmed.length === 4
      ? `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`
      : trimmed;
  }
  return fallback;
};

const hexToRgba = (hex, alpha) => {
  const normalized = normalizeHex(hex, '#000000');
  const value = normalized.replace('#', '');
  const number = parseInt(value, 16);
  const r = (number >> 16) & 255;
  const g = (number >> 8) & 255;
  const b = number & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const normalizeTokens = (tokens = {}) => ({
  accent: normalizeHex(tokens.accent, DEFAULT_TOKENS.accent),
  panelBg: normalizeHex(tokens.panelBg, DEFAULT_TOKENS.panelBg),
  cardBg: normalizeHex(tokens.cardBg, DEFAULT_TOKENS.cardBg),
  divider: normalizeHex(tokens.divider, DEFAULT_TOKENS.divider),
  textColor: normalizeHex(tokens.textColor, DEFAULT_TOKENS.textColor),
  mutedColor: normalizeHex(tokens.mutedColor, DEFAULT_TOKENS.mutedColor),
  overlayStart: normalizeHex(tokens.overlayStart, DEFAULT_TOKENS.overlayStart),
  overlayEnd: normalizeHex(tokens.overlayEnd, DEFAULT_TOKENS.overlayEnd),
  radius: clampNumber(tokens.radius, 8, 28, DEFAULT_TOKENS.radius),
  shadow: clampNumber(tokens.shadow, 0, 100, DEFAULT_TOKENS.shadow),
  overlayStrength: clampNumber(tokens.overlayStrength, 0, 100, DEFAULT_TOKENS.overlayStrength),
  searchStyle: SEARCH_STYLE_OPTIONS.some((option) => option.value === tokens.searchStyle)
    ? tokens.searchStyle
    : DEFAULT_TOKENS.searchStyle,
});

const buildShadow = (shadowStrength, yOffset, baseAlpha) => {
  const blur = 24 + shadowStrength * 0.55;
  const alpha = baseAlpha + shadowStrength / 420;
  return `0 ${yOffset}px ${blur.toFixed(0)}px rgba(0, 0, 0, ${alpha.toFixed(2)})`;
};

const buildOverlay = (tokens) => {
  const startAlpha = 0.08 + tokens.overlayStrength / 240;
  const endAlpha = 0.28 + tokens.overlayStrength / 160;
  return `radial-gradient(circle at 20% 20%, ${hexToRgba(
    tokens.overlayStart,
    Math.min(startAlpha, 0.45),
  )}, ${hexToRgba(tokens.overlayEnd, Math.min(endAlpha, 0.75))})`;
};

const buildSearchStyle = (tokens) => {
  switch (tokens.searchStyle) {
    case 'solid':
      return {
        background: tokens.cardBg,
        border: hexToRgba(tokens.divider, 0.7),
        shadow: buildShadow(tokens.shadow * 0.6, 14, 0.08),
      };
    case 'outline':
      return {
        background: hexToRgba(tokens.panelBg, 0.2),
        border: hexToRgba(tokens.accent, 0.55),
        shadow: `0 0 0 1px ${hexToRgba(tokens.accent, 0.25)}`,
      };
    case 'dark':
      return {
        background: hexToRgba('#0b1120', 0.78),
        border: hexToRgba('#334155', 0.7),
        shadow: buildShadow(tokens.shadow * 0.8, 18, 0.2),
      };
    case 'glass':
    default:
      return {
        background: hexToRgba(tokens.cardBg, 0.7),
        border: hexToRgba(tokens.cardBg, 0.45),
        shadow: buildShadow(tokens.shadow * 0.7, 18, 0.12),
      };
  }
};

const buildPresetCSS = (tokens) => {
  const normalized = normalizeTokens(tokens);
  const divider = hexToRgba(normalized.divider, 0.7);
  const panelShadow = buildShadow(normalized.shadow, 24, 0.1);
  const cardShadow = buildShadow(normalized.shadow, 12, 0.08);
  const overlay = buildOverlay(normalized);
  const search = buildSearchStyle(normalized);
  const placeholder = hexToRgba(normalized.textColor, 0.55);
  const accent = normalized.accent;
  const radius = normalized.radius;

  return `
:root {
  --preset-accent: ${accent};
}
.settingsOverlay {
  background: ${overlay} !important;
}
#modal {
  --settings-panel-bg: ${normalized.panelBg};
  --settings-card-bg: ${normalized.cardBg};
  --settings-card-divider: ${divider};
  --settings-card-shadow: ${cardShadow};
  --settings-panel-shadow: ${panelShadow};
  --settings-card-border: ${divider};
  --settings-muted: ${normalized.mutedColor};
  color: ${normalized.textColor};
}
#modal .settingsCard {
  border-radius: ${radius}px;
}
#modal .modalTopBar {
  background: ${normalized.cardBg};
}
#modal .settingsRefresh {
  background: ${normalized.cardBg};
  box-shadow: 0 0 0 1px ${divider};
}
#modal .closeModal {
  border-color: ${divider};
}
.settingsCard .modalHeader {
  border-bottom-color: ${divider};
}
.searchBar input[type='text'] {
  background: ${search.background};
  border: 1px solid ${search.border};
  box-shadow: ${search.shadow};
  border-radius: ${radius}px;
  color: ${normalized.textColor};
}
.searchBar input[type='text']::placeholder {
  color: ${placeholder};
}
.searchDropdown {
  background: ${normalized.cardBg};
  border: 1px solid ${divider};
  box-shadow: ${cardShadow};
}
.searchDropdown button {
  background: ${normalized.cardBg};
  border-color: ${divider};
  color: ${normalized.textColor};
}
.searchDropdownListActive {
  background: ${hexToRgba(accent, 0.16)};
  color: ${normalized.textColor};
}
.searchTypeToggle {
  color: ${normalized.textColor};
}
.searchIcons .navbarButton.searchEngineButton {
  color: ${accent};
  border-color: ${hexToRgba(accent, 0.45)};
}
.searchIcons .navbarButton.searchEngineButton:hover,
.searchIcons .navbarButton.searchEngineButton:focus,
.searchIcons .navbarButton.searchEngineButton:active {
  box-shadow: 0 0 0 1px ${hexToRgba(accent, 0.6)};
}
  `;
};

const loadCustomPresets = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(PRESET_STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored
      .filter((preset) => preset && typeof preset === 'object')
      .map((preset) => ({
        ...preset,
        name:
          typeof preset.name === 'string' && preset.name.trim()
            ? preset.name.trim()
            : variables.getMessage('modals.main.settings.sections.presets.unnamed'),
        tokens: normalizeTokens(preset.tokens),
        source: 'custom',
      }));
  } catch {
    return [];
  }
};

const createId = () => `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const formatDateStamp = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}_${String(date.getHours()).padStart(2, '0')}-${String(
    date.getMinutes(),
  ).padStart(2, '0')}-${String(date.getSeconds()).padStart(2, '0')}`;
};

const buildPreviewStyle = (tokens) => ({
  background: `linear-gradient(135deg, ${hexToRgba(tokens.overlayStart, 0.4)}, ${hexToRgba(
    tokens.overlayEnd,
    0.8,
  )})`,
});

function StylePresets({ onBack, compactHeader = false }) {
  const [customPresets, setCustomPresets] = useState(loadCustomPresets);
  const [activePresetId, setActivePresetId] = useState(
    (() => {
      const stored = localStorage.getItem(ACTIVE_PRESET_KEY);
      if (stored) return stored;
      const legacyCss = localStorage.getItem('customcss');
      return legacyCss ? 'legacy-custom' : 'default';
    })(),
  );
  const [editorState, setEditorState] = useState({
    open: false,
    mode: 'create',
    preset: {
      id: '',
      name: '',
      tokens: { ...DEFAULT_TOKENS },
    },
  });
  const [editorBaseline, setEditorBaseline] = useState({ ...DEFAULT_TOKENS });

  const legacyPreset = useMemo(() => {
    const css = localStorage.getItem('customcss') || '';
    const storedActive = localStorage.getItem(ACTIVE_PRESET_KEY);
    if (!css || (storedActive && storedActive !== 'legacy-custom')) {
      return null;
    }
    return {
      id: 'legacy-custom',
      name: variables.getMessage('modals.main.settings.sections.presets.legacy'),
      description: variables.getMessage('modals.main.settings.sections.presets.legacy_desc'),
      rawCss: css,
      source: 'legacy',
      preview: {
        background: 'linear-gradient(135deg, #e5e7eb, #94a3b8)',
        accent: '#64748b',
      },
    };
  }, []);

  const presets = useMemo(() => {
    const builtins = BUILTIN_PRESETS.map((preset) => ({
      ...preset,
      name: variables.getMessage(preset.nameKey),
      description: variables.getMessage(preset.descriptionKey),
      source: 'builtin',
    }));
    const legacy = legacyPreset ? [legacyPreset] : [];
    return [...builtins, ...legacy, ...customPresets];
  }, [customPresets, legacyPreset]);

  useEffect(() => {
    const knownIds = new Set(presets.map((preset) => preset.id));
    if (!knownIds.has(activePresetId)) {
      localStorage.setItem(ACTIVE_PRESET_KEY, 'default');
      setActivePresetId('default');
    }
  }, [activePresetId, presets]);

  const applyPreset = useCallback((preset) => {
    const css = preset.tokens ? buildPresetCSS(preset.tokens) : preset.rawCss || '';
    if (css) {
      localStorage.setItem('customcss', css);
    } else {
      localStorage.removeItem('customcss');
    }
    localStorage.setItem(ACTIVE_PRESET_KEY, preset.id);
    setActivePresetId(preset.id);
    EventBus.emitBuffered('refresh', 'other');
  }, []);

  const openEditor = useCallback((preset, mode) => {
    const tokens = preset?.tokens ? normalizeTokens(preset.tokens) : { ...DEFAULT_TOKENS };
    setEditorBaseline(tokens);
    setEditorState({
      open: true,
      mode,
      preset: {
        id: preset?.id || '',
        name: preset?.name || '',
        tokens,
      },
    });
  }, []);

  const closeEditor = useCallback(() => {
    setEditorState((prev) => ({ ...prev, open: false }));
  }, []);

  const updatePresetField = useCallback((field, value) => {
    setEditorState((prev) => ({
      ...prev,
      preset: { ...prev.preset, [field]: value },
    }));
  }, []);

  const updateTokenField = useCallback((field, value) => {
    setEditorState((prev) => ({
      ...prev,
      preset: {
        ...prev.preset,
        tokens: {
          ...prev.preset.tokens,
          [field]: value,
        },
      },
    }));
  }, []);

  const savePreset = useCallback(() => {
    const name =
      editorState.preset.name.trim() ||
      variables.getMessage('modals.main.settings.sections.presets.unnamed');
    const tokens = normalizeTokens(editorState.preset.tokens);

    if (editorState.mode === 'edit') {
      const updated = customPresets.map((preset) =>
        preset.id === editorState.preset.id ? { ...preset, name, tokens } : preset,
      );
      setCustomPresets(updated);
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
      const activePreset = presets.find((preset) => preset.id === editorState.preset.id);
      if (activePreset) {
        applyPreset({ ...activePreset, name, tokens });
      }
    } else {
      const id = createId();
      const newPreset = { id, name, tokens, source: 'custom' };
      const updated = [...customPresets, newPreset];
      setCustomPresets(updated);
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
      applyPreset(newPreset);
    }

    closeEditor();
  }, [applyPreset, closeEditor, customPresets, editorState, presets]);

  const duplicatePreset = useCallback(
    (preset) => {
      if (!preset.tokens) {
        return;
      }
      const tokens = normalizeTokens(preset.tokens);
      const newPreset = {
        id: createId(),
        name: `${preset.name} ${variables.getMessage(
          'modals.main.settings.sections.presets.copy_suffix',
        )}`,
        tokens,
        source: 'custom',
      };
      const updated = [...customPresets, newPreset];
      setCustomPresets(updated);
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
      applyPreset(newPreset);
    },
    [applyPreset, customPresets],
  );

  const deletePreset = useCallback(
    (presetId) => {
      const updated = customPresets.filter((preset) => preset.id !== presetId);
      setCustomPresets(updated);
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
      if (activePresetId === presetId) {
        applyPreset(BUILTIN_PRESETS[0]);
      }
    },
    [activePresetId, applyPreset, customPresets],
  );

  const importPresets = useCallback(
    (content) => {
      let payload;
      try {
        payload = JSON.parse(content);
      } catch {
        toast(variables.getMessage('toasts.error'));
        return;
      }

      const list = Array.isArray(payload) ? payload : payload?.presets;
      if (!Array.isArray(list)) {
        toast(variables.getMessage('toasts.error'));
        return;
      }

      const existingIds = new Set([
        ...BUILTIN_PRESETS.map((preset) => preset.id),
        ...customPresets.map((preset) => preset.id),
      ]);

      const normalized = list
        .filter((preset) => preset && typeof preset === 'object')
        .map((preset) => {
          const tokens = normalizeTokens(preset.tokens || {});
          const name =
            typeof preset.name === 'string' && preset.name.trim()
              ? preset.name.trim()
              : variables.getMessage('modals.main.settings.sections.presets.unnamed');
          let id = typeof preset.id === 'string' ? preset.id : createId();
          while (existingIds.has(id)) {
            id = createId();
          }
          existingIds.add(id);
          return { id, name, tokens, source: 'custom' };
        });

      if (!normalized.length) {
        toast(variables.getMessage('toasts.error'));
        return;
      }

      const updated = [...customPresets, ...normalized];
      setCustomPresets(updated);
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
      toast(variables.getMessage('toasts.imported'));
    },
    [customPresets],
  );

  const exportPresets = useCallback(() => {
    const payload = {
      version: 1,
      presets: customPresets.map(({ id, name, tokens }) => ({ id, name, tokens })),
    };
    const filename = `yitab_style_presets_${formatDateStamp()}.json`;
    saveFile(payload, filename);
  }, [customPresets]);

  const resetEditor = useCallback(() => {
    setEditorState((prev) => ({
      ...prev,
      preset: {
        ...prev.preset,
        tokens: { ...editorBaseline },
      },
    }));
  }, [editorBaseline]);

  return (
    <div className="presetSection">
      <Header
        title={variables.getMessage('modals.main.settings.sections.advanced.title')}
        secondaryTitle={variables.getMessage('modals.main.settings.sections.presets.title')}
        goBack={onBack}
        hideTitle={compactHeader}
      >
        <Button
          type="settings"
          icon={<MdAdd />}
          label={variables.getMessage('modals.main.settings.sections.presets.actions.new')}
          onClick={() =>
            openEditor(
              {
                name: '',
                tokens: { ...DEFAULT_TOKENS },
              },
              'create',
            )
          }
        />
        <Button
          type="secondary"
          icon={<MdUpload />}
          label={variables.getMessage('modals.main.settings.buttons.import')}
          onClick={() => document.getElementById(FILE_INPUT_ID)?.click()}
        />
        <Button
          type="secondary"
          icon={<MdDownload />}
          label={variables.getMessage('modals.main.settings.buttons.export')}
          onClick={exportPresets}
        />
      </Header>

      <div className="presetNote">
        {variables.getMessage('modals.main.settings.sections.presets.subtitle')}
      </div>

      <div className="presetGrid">
        {presets.map((preset) => {
          const active = preset.id === activePresetId;
          const tokens = preset.tokens ? normalizeTokens(preset.tokens) : null;
          const previewStyle = tokens
            ? buildPreviewStyle(tokens)
            : { background: preset.preview?.background || '#f1f5f9' };
          const swatchAccent = tokens?.accent || preset.preview?.accent || '#94a3b8';

          return (
            <div
              key={preset.id}
              className={`presetCard${active ? ' presetCard--active' : ''}`}
            >
              <div className="presetPreview" style={previewStyle}>
                <span className="presetAccent" style={{ background: swatchAccent }} />
              </div>
              <div className="presetMeta">
                <span className="presetName">{preset.name}</span>
                {preset.description ? (
                  <span className="presetDescription">{preset.description}</span>
                ) : null}
              </div>
              <div className="presetActions">
                <button
                  type="button"
                  className={`presetActionButton${active ? ' presetActionButton--active' : ''}`}
                  onClick={() => applyPreset(preset)}
                >
                  {active ? <MdCheck /> : null}
                  {active
                    ? variables.getMessage('modals.main.settings.sections.presets.actions.applied')
                    : variables.getMessage('modals.main.settings.sections.presets.actions.apply')}
                </button>
                {preset.source === 'custom' && (
                  <>
                    <button
                      type="button"
                      className="presetActionButton presetActionButton--ghost"
                      onClick={() => openEditor(preset, 'edit')}
                    >
                      <MdEdit />
                      {variables.getMessage('modals.main.settings.sections.presets.actions.edit')}
                    </button>
                    <button
                      type="button"
                      className="presetActionButton presetActionButton--ghost"
                      onClick={() => duplicatePreset(preset)}
                    >
                      <MdContentCopy />
                      {variables.getMessage('modals.main.settings.sections.presets.actions.duplicate')}
                    </button>
                    <button
                      type="button"
                      className="presetActionButton presetActionButton--danger"
                      onClick={() => deletePreset(preset.id)}
                    >
                      <MdDelete />
                      {variables.getMessage('modals.main.settings.sections.presets.actions.delete')}
                    </button>
                  </>
                )}
                {preset.source === 'builtin' && tokens && (
                  <button
                    type="button"
                    className="presetActionButton presetActionButton--ghost"
                    onClick={() => duplicatePreset(preset)}
                  >
                    <MdContentCopy />
                    {variables.getMessage('modals.main.settings.sections.presets.actions.duplicate')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editorState.open && (
        <div className="presetEditor">
          <div className="presetEditorHeader">
            <span className="presetEditorTitle">
              {variables.getMessage(
                editorState.mode === 'edit'
                  ? 'modals.main.settings.sections.presets.editor.title_edit'
                  : 'modals.main.settings.sections.presets.editor.title_new',
              )}
            </span>
            <div className="presetEditorActions">
              <button
                type="button"
                className="presetActionButton presetActionButton--ghost"
                onClick={resetEditor}
              >
                {variables.getMessage('modals.main.settings.sections.presets.actions.reset')}
              </button>
              <button
                type="button"
                className="presetActionButton presetActionButton--ghost"
                onClick={closeEditor}
              >
                {variables.getMessage('modals.main.settings.sections.presets.actions.cancel')}
              </button>
              <button
                type="button"
                className="presetActionButton"
                onClick={savePreset}
              >
                {variables.getMessage('modals.main.settings.sections.presets.actions.save_apply')}
              </button>
            </div>
          </div>

          <div className="presetEditorBody">
            <div className="presetForm">
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.name')}</span>
                <input
                  type="text"
                  value={editorState.preset.name}
                  onChange={(event) => updatePresetField('name', event.target.value)}
                  placeholder={variables.getMessage('modals.main.settings.sections.presets.unnamed')}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.accent')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.accent, DEFAULT_TOKENS.accent)}
                  onChange={(event) => updateTokenField('accent', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.panel_bg')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.panelBg, DEFAULT_TOKENS.panelBg)}
                  onChange={(event) => updateTokenField('panelBg', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.card_bg')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.cardBg, DEFAULT_TOKENS.cardBg)}
                  onChange={(event) => updateTokenField('cardBg', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.divider')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.divider, DEFAULT_TOKENS.divider)}
                  onChange={(event) => updateTokenField('divider', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.text')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.textColor, DEFAULT_TOKENS.textColor)}
                  onChange={(event) => updateTokenField('textColor', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.muted')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.mutedColor, DEFAULT_TOKENS.mutedColor)}
                  onChange={(event) => updateTokenField('mutedColor', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.overlay_start')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.overlayStart, DEFAULT_TOKENS.overlayStart)}
                  onChange={(event) => updateTokenField('overlayStart', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.overlay_end')}</span>
                <input
                  type="color"
                  value={normalizeHex(editorState.preset.tokens.overlayEnd, DEFAULT_TOKENS.overlayEnd)}
                  onChange={(event) => updateTokenField('overlayEnd', event.target.value)}
                />
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.search_style')}</span>
                <select
                  value={editorState.preset.tokens.searchStyle}
                  onChange={(event) => updateTokenField('searchStyle', event.target.value)}
                >
                  {SEARCH_STYLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {variables.getMessage(option.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.radius')}</span>
                <div className="presetRange">
                  <input
                    type="range"
                    min="8"
                    max="28"
                    value={editorState.preset.tokens.radius}
                    onChange={(event) =>
                      updateTokenField('radius', clampNumber(event.target.value, 8, 28, 18))
                    }
                  />
                  <span className="presetValue">{editorState.preset.tokens.radius}</span>
                </div>
              </label>
              <label className="presetField">
                <span>{variables.getMessage('modals.main.settings.sections.presets.editor.shadow')}</span>
                <div className="presetRange">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={editorState.preset.tokens.shadow}
                    onChange={(event) =>
                      updateTokenField('shadow', clampNumber(event.target.value, 0, 100, 45))
                    }
                  />
                  <span className="presetValue">{editorState.preset.tokens.shadow}</span>
                </div>
              </label>
              <label className="presetField">
                <span>
                  {variables.getMessage('modals.main.settings.sections.presets.editor.overlay_strength')}
                </span>
                <div className="presetRange">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={editorState.preset.tokens.overlayStrength}
                    onChange={(event) =>
                      updateTokenField(
                        'overlayStrength',
                        clampNumber(event.target.value, 0, 100, 40),
                      )
                    }
                  />
                  <span className="presetValue">{editorState.preset.tokens.overlayStrength}</span>
                </div>
              </label>
            </div>
            <div className="presetEditorPreview">
              <div
                className="presetPreview presetPreview--large"
                style={buildPreviewStyle(normalizeTokens(editorState.preset.tokens))}
              >
                <span
                  className="presetAccent"
                  style={{ background: normalizeTokens(editorState.preset.tokens).accent }}
                />
              </div>
              <span className="presetPreviewLabel">
                {variables.getMessage('modals.main.settings.sections.presets.preview')}
              </span>
            </div>
          </div>
        </div>
      )}

      <FileUpload
        id={FILE_INPUT_ID}
        accept="application/json"
        type="settings"
        loadFunction={(content) => importPresets(content)}
      />
    </div>
  );
}

export { StylePresets as default, StylePresets };
