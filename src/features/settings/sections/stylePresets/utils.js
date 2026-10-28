import { DEFAULT_TOKENS, SEARCH_STYLE_OPTIONS } from './constants';

export const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
};

export const normalizeHex = (value, fallback) => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#([0-9a-fA-F]{3}){1,2}$/.test(trimmed)) {
    return trimmed.length === 4
      ? `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`
      : trimmed;
  }
  return fallback;
};

export const hexToRgba = (hex, alpha) => {
  const normalized = normalizeHex(hex, '#000000');
  const value = normalized.replace('#', '');
  const number = parseInt(value, 16);
  const r = (number >> 16) & 255;
  const g = (number >> 8) & 255;
  const b = number & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const normalizeTokens = (tokens = {}) => ({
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

export const buildPresetCSS = (tokens) => {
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
#center .searchBar {
  background: ${search.background};
  border: 1px solid ${search.border};
  box-shadow: ${search.shadow};
  border-radius: ${radius}px;
}
#center .searchBar textarea.searchTextarea {
  color: ${normalized.textColor};
}
#center .searchBar textarea.searchTextarea::placeholder {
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

export const createId = () =>
  `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const formatDateStamp = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}_${String(date.getHours()).padStart(2, '0')}-${String(
    date.getMinutes(),
  ).padStart(2, '0')}-${String(date.getSeconds()).padStart(2, '0')}`;
};

export const buildPreviewStyle = (tokens) => ({
  background: `linear-gradient(135deg, ${hexToRgba(tokens.overlayStart, 0.4)}, ${hexToRgba(
    tokens.overlayEnd,
    0.8,
  )})`,
});
