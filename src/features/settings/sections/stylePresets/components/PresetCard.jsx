import { Surface } from 'components/Elements/Surface';
import { Button } from 'components/Elements/Button';
import { memo, useMemo } from 'react';
import {
  MdCheck,
  MdContentCopy,
  MdDelete,
  MdEdit,
} from 'react-icons/md';

import variables from 'config/variables';
import { buildPreviewStyle, normalizeTokens } from '../utils';

function PresetCard({
  preset,
  isActive,
  onApply,
  onEdit,
  onDuplicate,
  onDelete,
}) {
  const tokens = useMemo(() => (preset.tokens ? normalizeTokens(preset.tokens) : null), [preset]);
  const previewStyle = tokens
    ? buildPreviewStyle(tokens)
    : { background: preset.preview?.background || '#f1f5f9' };
  const swatchAccent = tokens?.accent || preset.preview?.accent || '#94a3b8';

  return (
    <Surface active={isActive} className={`presetCard${isActive ? ' presetCard--active' : ''}`}>
      <div className="presetPreview" style={previewStyle}>
        <span className="presetAccent" style={{ background: swatchAccent }} />
      </div>
      <div className="presetMeta">
        <span className="presetName">{preset.name}</span>
        {preset.description ? <span className="presetDescription">{preset.description}</span> : null}
      </div>
      <div className="presetActions">
        <Button variant="primary"
          type="button"
          className={`presetActionButton${isActive ? ' presetActionButton--active' : ''}`}
          onClick={() => onApply(preset)}
        >
          {isActive ? <MdCheck /> : null}
          {isActive
            ? variables.getMessage('modals.main.settings.sections.presets.actions.applied')
            : variables.getMessage('modals.main.settings.sections.presets.actions.apply')}
        </Button>
        {preset.source === 'custom' ? (
          <>
            <Button variant="ghost"
              type="button"
              className="presetActionButton presetActionButton--ghost"
              onClick={() => onEdit(preset)}
            >
              <MdEdit />
              {variables.getMessage('modals.main.settings.sections.presets.actions.edit')}
            </Button>
            <Button variant="ghost"
              type="button"
              className="presetActionButton presetActionButton--ghost"
              onClick={() => onDuplicate(preset)}
            >
              <MdContentCopy />
              {variables.getMessage('modals.main.settings.sections.presets.actions.duplicate')}
            </Button>
            <Button variant="danger"
              type="button"
              className="presetActionButton presetActionButton--danger"
              onClick={() => onDelete(preset.id)}
            >
              <MdDelete />
              {variables.getMessage('modals.main.settings.sections.presets.actions.delete')}
            </Button>
          </>
        ) : null}
        {preset.source === 'builtin' && tokens ? (
          <Button variant="ghost"
            type="button"
            className="presetActionButton presetActionButton--ghost"
            onClick={() => onDuplicate(preset)}
          >
            <MdContentCopy />
            {variables.getMessage('modals.main.settings.sections.presets.actions.duplicate')}
          </Button>
        ) : null}
      </div>
    </Surface>
  );
}

export default memo(PresetCard);
