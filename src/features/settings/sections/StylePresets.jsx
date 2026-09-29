import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { MdAdd, MdDownload, MdUpload } from 'react-icons/md';

import variables from 'config/variables';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { saveFile } from 'utils/saveFile';
import { local as localStorage } from 'utils/storage';
import { Header } from 'components/Layout/Settings';
import { Button } from 'components/Elements';
import { FileUpload } from 'components/Form/Settings';

import {
  ACTIVE_PRESET_KEY,
  BUILTIN_PRESETS,
  DEFAULT_TOKENS,
  FILE_INPUT_ID,
  PRESET_STORAGE_KEY,
} from './stylePresets/constants';
import PresetCard from './stylePresets/components/PresetCard';
import PresetEditor from './stylePresets/components/PresetEditor';
import { buildPresetCSS, createId, formatDateStamp, normalizeTokens } from './stylePresets/utils';

const loadCustomPresets = () => {
  try {
    const stored = localStorage.getObject(PRESET_STORAGE_KEY, []);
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

function StylePresets({ onBack, compactHeader = false }) {
  const [customPresets, setCustomPresets] = useState(loadCustomPresets);
  const [activePresetId, setActivePresetId] = useState(
    (() => {
      const stored = localStorage.get(ACTIVE_PRESET_KEY);
      if (stored) return stored;
      const legacyCss = localStorage.get('customcss');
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
    const css = localStorage.get('customcss') || '';
    const storedActive = localStorage.get(ACTIVE_PRESET_KEY);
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
      localStorage.set(ACTIVE_PRESET_KEY, 'default');
      setActivePresetId('default');
    }
  }, [activePresetId, presets]);

  const applyPreset = useCallback((preset) => {
    const css = preset.tokens ? buildPresetCSS(preset.tokens) : preset.rawCss || '';
    if (css) {
      localStorage.set('customcss', css);
    } else {
      localStorage.remove('customcss');
    }
    localStorage.set(ACTIVE_PRESET_KEY, preset.id);
    setActivePresetId(preset.id);
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.OTHER);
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
      localStorage.setObject(PRESET_STORAGE_KEY, updated);
      const activePreset = presets.find((preset) => preset.id === editorState.preset.id);
      if (activePreset) {
        applyPreset({ ...activePreset, name, tokens });
      }
    } else {
      const id = createId();
      const newPreset = { id, name, tokens, source: 'custom' };
      const updated = [...customPresets, newPreset];
      setCustomPresets(updated);
      localStorage.setObject(PRESET_STORAGE_KEY, updated);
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
      localStorage.setObject(PRESET_STORAGE_KEY, updated);
      applyPreset(newPreset);
    },
    [applyPreset, customPresets],
  );

  const deletePreset = useCallback(
    (presetId) => {
      const updated = customPresets.filter((preset) => preset.id !== presetId);
      setCustomPresets(updated);
      localStorage.setObject(PRESET_STORAGE_KEY, updated);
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
      localStorage.setObject(PRESET_STORAGE_KEY, updated);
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
        {presets.map((preset) => (
          <PresetCard
            key={preset.id}
            preset={preset}
            isActive={preset.id === activePresetId}
            onApply={applyPreset}
            onEdit={(value) => openEditor(value, 'edit')}
            onDuplicate={duplicatePreset}
            onDelete={deletePreset}
          />
        ))}
      </div>

      {editorState.open ? (
        <PresetEditor
          editorState={editorState}
          onReset={resetEditor}
          onCancel={closeEditor}
          onSave={savePreset}
          onUpdatePresetField={updatePresetField}
          onUpdateTokenField={updateTokenField}
        />
      ) : null}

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
