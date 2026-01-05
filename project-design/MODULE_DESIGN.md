# MODULE_DESIGN

## Search (`src/features/search/`)

### Entry Component

- `src/features/search/Search.jsx`
  - Renders the search widget UI.
  - Supports search modes: `web`, `images`, `translate`.
  - Delegates stateful behavior to hooks (below) to keep the component small and testable.

### Hooks

- `src/features/search/hooks/useSearchLayout.js`
  - Responsibilities:
    - Reads/persists search sizing settings (`searchSize`, `searchHeight`, `searchLength`, multiline).
    - Manages search position editing (dragging, bounds, ratio persistence) and the on-screen toolbar sizing sliders.
    - Listens to `EventBus` refresh events to re-sync from localStorage.
  - Key outputs: `position`, `isPositionEditing`, `searchScale`, `handlePointerDown`, `handleResizeWheel`, `handleSizeChange`, `resetSizeToDefault`.

- `src/features/search/hooks/useSearchEngines.js`
  - Responsibilities:
    - Resolves the active engine per search mode (`searchEngine` / `imageEngine` / `translateEngine`).
    - Manages the engine dropdown open/close, placement, and max-height layout.
    - Listens to `EventBus` refresh events to re-sync engine selection from localStorage.

- `src/features/search/hooks/useSearchStyle.js`
  - Responsibilities:
    - Reads/persists search style settings (opacity, blur, radius, preset, accent).
    - Listens to `EventBus` refresh events for style changes.

- `src/features/search/hooks/useSearchTextarea.js`
  - Responsibilities:
    - Manages textarea behavior (auto height, Enter/Shift+Enter, clear animations, multiline expansion).

- `src/features/search/hooks/useImageUpload.js`
  - Responsibilities:
    - Handles image upload flow for “search by image” mode (file input, preview placement, uploading state).

### Constants & Utilities

- `src/features/search/constants.js`: shared bounds/keys/defaults for search sizing and position storage.
- `src/features/search/layout/utils.js`: small pure helpers (clamp, viewport-based max length, screen scale, ratio normalization).

## Icons (`src/features/icons/`)

- `src/features/icons/Icons.jsx`: main icons UI.
- `src/features/icons/components/`: extracted UI pieces (e.g., `PaginatedGrid.jsx`, `IconsDesktopPortal.jsx`).
- `src/features/icons/layout/`: layout constants and storage helpers.

## Style Presets (`src/features/misc/sections/stylePresets/`)

Style preset logic is split into small modules:
- `constants.js`: default values and preset definitions.
- `utils.js`: formatting and shared helpers.
- `components/PresetCard.jsx` and `components/PresetEditor.jsx`: UI pieces used by the settings section.

