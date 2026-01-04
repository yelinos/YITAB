# Animation Settings Redesign Plan

## Goal Description
Redesign the Animation Settings to provide granular control (Enable/Disable, Speed, Style) for *every* animation, while removing clutter by deleting non-default search presets. Ensure the UI ("link cards/rail cards") is consistent and optimized.

## User Review Required
> [!IMPORTANT]
> **Removal of Presets**: The following search bar animation presets will be **permanently removed**: Geometric, Aurora, Neon, Candy, Minimal. Only the "Default" preset will remain.

## Proposed Changes

### `src/utils/settings/load.js`

#### [MODIFY] [load.js](file:///d:/Cil_work/YITAB/src/utils/settings/load.js)
-   **Refactor**: Replace the separate `durationMap`, `delayMap`, and `setAnim...` calls with a unified `animationConfig` array.
    -   Each entry will define: `key` (localStorage), `durationVar` (CSS), `defaultDuration`, `styleKey` (optional), `styles` (optional map).
-   **Logic Update**: Update user settings application logic to:
    -   Read `anim{Key}Speed` for each animation.
    -   Calculate final duration: `baseDuration * (globalSpeedScale / localSpeedScale)`. (Note: Speed 2x = 0.5x duration).
    -   Apply styles if `styleKey` is present.
-   **Cleanup**: Remove entries for `geometric`, `aurora`, `neon`, `candy`, `minimal`.

### `src/features/misc/sections/Animations.jsx`

#### [MODIFY] [Animations.jsx](file:///d:/Cil_work/YITAB/src/features/misc/sections/Animations.jsx)
-   **Remove Sections**: Delete UI code for the removed presets.
-   **New Component**: Create `AnimationControl` (or enhance `AnimationToggleRow`) to render:
    -   **Title/Subtitle** (Standard Content)
    -   **Controls** (Action area):
        -   **Style Dropdown**: If the animation supports styles.
        -   **Speed Slider**: A new compact slider component to adjust speed (0.5x - 2x) specific to this animation.
        -   **Switch**: Enable/Disable.
-   **Consistency**: Ensure the new Speed Slider looks "native" and consistent with the "rail card" (settings row) aesthetic.

### `src/components/Form/Settings/Slider/Slider.jsx` (or new CompactSlider)

#### [NEW] [CompactSlider](file:///d:/Cil_work/YITAB/src/components/Form/Settings/Slider/CompactSlider.jsx)
-   Create a smaller, inline version of the Slider component suitable for embedding inside a Settings Row (`Action` area) without breaking layout.

## Verification Plan

### Manual Verification
1.  **Visual Check**: Open Settings -> Animations.
    -   Confirm "Geometric", "Aurora" etc. are gone.
    -   Confirm every remaining animation row has a Switch, a Speed Slider, and (if applicable) a Style definition.
2.  **Functional Check**:
    -   Toggle animations on/off.
    -   Adjust **Global Speed** -> Verify all animations speed up/slow down.
    -   Adjust **Local Speed** for a specific animation (e.g., Search Hover) -> Verify *only* that animation changes speed relative to others.
    -   Change **Style** (if available) -> Verify the easing/animation style changes.
