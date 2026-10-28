import { FormField } from 'components/Elements/FormField';
import { Surface } from 'components/Elements/Surface';
import { TextField } from 'components/Elements/TextField';
import { Button } from 'components/Elements/Button';
import { memo, useMemo } from 'react';

import variables from 'config/variables';
import { DEFAULT_TOKENS, SEARCH_STYLE_OPTIONS } from '../constants';
import { buildPreviewStyle, clampNumber, normalizeHex, normalizeTokens } from '../utils';

function PresetEditor({
  editorState,
  onReset,
  onCancel,
  onSave,
  onUpdatePresetField,
  onUpdateTokenField,
}) {
  const normalizedTokens = useMemo(
    () => normalizeTokens(editorState.preset.tokens),
    [editorState.preset.tokens],
  );

  return (
    <Surface className="presetEditor">
      <div className="presetEditorHeader">
        <span className="presetEditorTitle">
          {variables.getMessage(
            editorState.mode === 'edit'
              ? 'modals.main.settings.sections.presets.editor.title_edit'
              : 'modals.main.settings.sections.presets.editor.title_new',
          )}
        </span>
        <div className="presetEditorActions">
          <Button variant="ghost"
            type="button"
            className="presetActionButton presetActionButton--ghost"
            onClick={onReset}
          >
            {variables.getMessage('modals.main.settings.sections.presets.actions.reset')}
          </Button>
          <Button variant="ghost"
            type="button"
            className="presetActionButton presetActionButton--ghost"
            onClick={onCancel}
          >
            {variables.getMessage('modals.main.settings.sections.presets.actions.cancel')}
          </Button>
          <Button variant="primary" type="button" className="presetActionButton" onClick={onSave}>
            {variables.getMessage('modals.main.settings.sections.presets.actions.save_apply')}
          </Button>
        </div>
      </div>

      <div className="presetEditorBody">
        <div className="presetForm">
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.name')}</span>
            <TextField
              type="text"
              value={editorState.preset.name}
              onChange={(event) => onUpdatePresetField('name', event.target.value)}
              placeholder={variables.getMessage('modals.main.settings.sections.presets.unnamed')}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.accent')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.accent, DEFAULT_TOKENS.accent)}
              onChange={(event) => onUpdateTokenField('accent', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.panel_bg')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.panelBg, DEFAULT_TOKENS.panelBg)}
              onChange={(event) => onUpdateTokenField('panelBg', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.card_bg')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.cardBg, DEFAULT_TOKENS.cardBg)}
              onChange={(event) => onUpdateTokenField('cardBg', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.divider')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.divider, DEFAULT_TOKENS.divider)}
              onChange={(event) => onUpdateTokenField('divider', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.text')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.textColor, DEFAULT_TOKENS.textColor)}
              onChange={(event) => onUpdateTokenField('textColor', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.muted')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.mutedColor, DEFAULT_TOKENS.mutedColor)}
              onChange={(event) => onUpdateTokenField('mutedColor', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.overlay_start')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.overlayStart, DEFAULT_TOKENS.overlayStart)}
              onChange={(event) => onUpdateTokenField('overlayStart', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.overlay_end')}</span>
            <TextField
              type="color"
              value={normalizeHex(editorState.preset.tokens.overlayEnd, DEFAULT_TOKENS.overlayEnd)}
              onChange={(event) => onUpdateTokenField('overlayEnd', event.target.value)}
            />
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.search_style')}</span>
            <TextField as="select"
              value={editorState.preset.tokens.searchStyle}
              onChange={(event) => onUpdateTokenField('searchStyle', event.target.value)}
            >
              {SEARCH_STYLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {variables.getMessage(option.labelKey)}
                </option>
              ))}
            </TextField>
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.radius')}</span>
            <div className="presetRange">
              <TextField
                type="range"
                min="8"
                max="28"
                value={editorState.preset.tokens.radius}
                onChange={(event) =>
                  onUpdateTokenField('radius', clampNumber(event.target.value, 8, 28, 18))
                }
              />
              <span className="presetValue">{editorState.preset.tokens.radius}</span>
            </div>
          </FormField>
          <FormField className="presetField">
            <span>{variables.getMessage('modals.main.settings.sections.presets.editor.shadow')}</span>
            <div className="presetRange">
              <TextField
                type="range"
                min="0"
                max="100"
                value={editorState.preset.tokens.shadow}
                onChange={(event) =>
                  onUpdateTokenField('shadow', clampNumber(event.target.value, 0, 100, 45))
                }
              />
              <span className="presetValue">{editorState.preset.tokens.shadow}</span>
            </div>
          </FormField>
          <FormField className="presetField">
            <span>
              {variables.getMessage('modals.main.settings.sections.presets.editor.overlay_strength')}
            </span>
            <div className="presetRange">
              <TextField
                type="range"
                min="0"
                max="100"
                value={editorState.preset.tokens.overlayStrength}
                onChange={(event) =>
                  onUpdateTokenField(
                    'overlayStrength',
                    clampNumber(event.target.value, 0, 100, 40),
                  )
                }
              />
              <span className="presetValue">{editorState.preset.tokens.overlayStrength}</span>
            </div>
          </FormField>
        </div>
        <div className="presetEditorPreview">
          <div className="presetPreview presetPreview--large" style={buildPreviewStyle(normalizedTokens)}>
            <span className="presetAccent" style={{ background: normalizedTokens.accent }} />
          </div>
          <span className="presetPreviewLabel">
            {variables.getMessage('modals.main.settings.sections.presets.preview')}
          </span>
        </div>
      </div>
    </Surface>
  );
}

export default memo(PresetEditor);

