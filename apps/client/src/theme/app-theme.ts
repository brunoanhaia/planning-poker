import { COLOR_MODE_STORAGE_KEY } from '@planitpoker/shared';
import { ThemeConfig, theme } from 'antd';

/** The colour schemes the application can be rendered in. */
export type ColorMode = 'dark' | 'light';

export { COLOR_MODE_STORAGE_KEY };

const DARK_MODE_ALGORITHM = theme.darkAlgorithm;
const LIGHT_MODE_ALGORITHM = theme.defaultAlgorithm;

/**
 * Alpha applied to Ant Design's description text, in both schemes.
 *
 * Ant Design ships `0.45`, which measures 4.42:1 against the dark layout
 * background — just below the 4.5:1 WCAG AA threshold. `0.65` clears it with
 * margin in both schemes.
 */
const DESCRIPTION_TEXT_ALPHA = 0.65;

/** Full-strength body text, matching Ant Design's own `colorText` per scheme. */
const PRIMARY_TEXT_COLOR: Record<ColorMode, string> = {
    dark: 'rgba(255, 255, 255, 0.85)',
    light: 'rgba(0, 0, 0, 0.88)',
};

/**
 * Brand blue, used in both schemes.
 *
 * Ant Design's light default (`#1677ff`) puts white button text at 4.10:1 and
 * its dark default (`#1668dc`) puts the same text at 4.86:1. `#1668dc` is the
 * one blue in Ant Design's ramp that clears 4.5:1 for white text, and it also
 * clears 4.5:1 as text on a white surface, so a single value serves both.
 */
const PRIMARY_COLOR = '#1668dc';

/** Toned-down but readable text used for descriptions, hints and idle tabs. */
const DESCRIPTION_TEXT_COLOR: Record<ColorMode, string> = {
    dark: `rgba(255, 255, 255, ${DESCRIPTION_TEXT_ALPHA})`,
    light: `rgba(0, 0, 0, ${DESCRIPTION_TEXT_ALPHA})`,
};

/**
 * Border colour for inputs, selects and default buttons.
 *
 * Ant Design derives those borders from `colorBorder`, whose stock values are
 * `#424242` in the dark scheme (1.83:1 against the layout) and `#d9d9d9` in the
 * light one (1.41:1 against white). WCAG 1.4.11 asks for 3:1 on the boundary of
 * a user-interface control, so both schemes get a value that clears it on the
 * layout and on the elevated surface.
 */
const BORDER_COLOR: Record<ColorMode, string> = {
    dark: '#6b6b6b',
    light: '#8c8c8c',
};

/**
 * Hint text inside an empty input.
 *
 * Ant Design's dark placeholder (`rgba(255, 255, 255, 0.25)`) measures 2.24:1
 * against the input surface, far below the 4.5:1 WCAG AA threshold for text.
 * These opaque values clear it in both schemes without reading as entered text.
 */
const PLACEHOLDER_TEXT_COLOR: Record<ColorMode, string> = {
    dark: '#8c8c8c',
    light: '#6b6b6b',
};

/**
 * Error text and danger-button colour.
 *
 * Ant Design's stock `colorError`/`colorErrorText` measures 3.27:1 on white and
 * 3.89:1 on the dark elevated surface, both below the 4.5:1 WCAG AA threshold
 * for normal text. These values clear it on every surface the application
 * renders: `#cf1322` on white is 5.57:1, and `#ff7875` is 7.19:1 on the dark
 * layout. A solid danger button keeps its text readable by switching to a dark
 * label on the light red in the dark scheme.
 */
const ERROR_COLOR: Record<ColorMode, string> = {
    dark: '#ff7875',
    light: '#cf1322',
};

/** Hover red, kept readable against text and as a solid danger background. */
const ERROR_HOVER_COLOR: Record<ColorMode, string> = {
    dark: '#ffa39e',
    light: '#d4380d',
};

/** Pressed red, kept readable against text and as a solid danger background. */
const ERROR_ACTIVE_COLOR: Record<ColorMode, string> = {
    dark: '#ffc9c9',
    light: '#a8071a',
};

/** Text colour Ant Design paints on a solid danger button, per scheme. */
const DANGER_SOLID_TEXT_COLOR: Record<ColorMode, string> = {
    dark: '#141414',
    light: '#ffffff',
};

/**
 * Builds the global Ant Design theme for a colour scheme.
 *
 * Rendering uses stock Ant Design tokens; the only overrides are WCAG AA
 * contrast corrections for two combinations Ant Design itself does not pass:
 *
 * - description text, at 4.42:1 on the dark layout background;
 * - error text and danger buttons, at 3.27:1 on white and 3.89:1 on the dark
 *   elevated surface;
 * - the selected tab label, which Ant Design paints in `colorPrimary`
 *   (3.55:1 on a dark card and 4.10:1 on white);
 * - white text on the light primary button, at 4.10:1;
 * - the control border, at 1.83:1 in the dark scheme and 1.41:1 in the light
 *   one;
 * - placeholder text, at 2.24:1 in the dark scheme.
 *
 * The selected tab is therefore marked with full-strength text against
 * toned-down siblings, while the primary underline still carries the brand
 * colour.
 *
 * @param mode - The colour scheme to render.
 * @returns A `ConfigProvider` theme configuration.
 */
export const getAppTheme = (mode: ColorMode): ThemeConfig => ({
    algorithm: mode === 'dark' ? DARK_MODE_ALGORITHM : LIGHT_MODE_ALGORITHM,
    components: {
        Button: {
            dangerColor: DANGER_SOLID_TEXT_COLOR[mode],
        },
        Tabs: {
            itemColor: DESCRIPTION_TEXT_COLOR[mode],
            itemSelectedColor: PRIMARY_TEXT_COLOR[mode],
        },
    },
    token: {
        colorBorder: BORDER_COLOR[mode],
        colorError: ERROR_COLOR[mode],
        colorErrorActive: ERROR_ACTIVE_COLOR[mode],
        colorErrorHover: ERROR_HOVER_COLOR[mode],
        colorErrorText: ERROR_COLOR[mode],
        colorErrorTextActive: ERROR_ACTIVE_COLOR[mode],
        colorErrorTextHover: ERROR_HOVER_COLOR[mode],
        colorPrimary: PRIMARY_COLOR,
        colorTextDescription: DESCRIPTION_TEXT_COLOR[mode],
        colorTextPlaceholder: PLACEHOLDER_TEXT_COLOR[mode],
    },
});

/**
 * Reads the persisted colour scheme, defaulting to dark when unset or unknown.
 *
 * @returns The stored colour scheme, or `dark` when there is nothing valid to read.
 */
export const readStoredColorMode = (): ColorMode =>
    localStorage.getItem(COLOR_MODE_STORAGE_KEY) === 'light' ? 'light' : 'dark';

/**
 * Persists the colour scheme so it survives a reload.
 *
 * @param mode - The colour scheme to persist.
 */
export const storeColorMode = (mode: ColorMode): void => {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
};
