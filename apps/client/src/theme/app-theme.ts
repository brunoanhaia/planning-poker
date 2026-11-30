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
 * Brand blue seed, split by scheme.
 *
 * The light scheme keeps `#1668dc`, which clears 4.5:1 for white text on a
 * solid primary button and 4.5:1 as text on white. The dark scheme moves to
 * `#2f7bff`: a seed is not the rendered colour — the dark algorithm derives
 * `#2b6cdc` from it, which reads 3.36:1 on the dark card as a state indicator
 * (the old seed rendered 2.58:1 there, the subject of #105) while a white
 * primary label still measures 4.91:1 on the derived fill.
 */
const PRIMARY_COLOR: Record<ColorMode, string> = {
    dark: '#2f7bff',
    light: '#1668dc',
};

/**
 * Text colour Ant Design paints on a solid primary button, per scheme.
 *
 * Both schemes keep white: the dark algorithm already darkens the seed so the
 * white label clears 4.5:1 on the derived fill (4.90:1 measured), and a dark
 * label would only pass against the raw seed — a colour the rendered button
 * never paints. Hover and active keep Ant Design's own derived ramp for the
 * same reason: every value light enough to look like a hover drops white text
 * below 4.5:1, so pinning one would introduce a violation the axe sweep cannot
 * even measure.
 */
const PRIMARY_SOLID_TEXT_COLOR: Record<ColorMode, string> = {
    dark: '#ffffff',
    light: '#ffffff',
};

/**
 * Focus indicator colour, per scheme.
 *
 * Ant Design draws keyboard focus with `colorPrimaryBorder`, whose stock dark
 * value (`rgb(21, 45, 80)`) measures 1.34:1 against the card — invisible in
 * practice, and the subject of #105. These rings clear 3:1 everywhere the
 * application renders: `#78b9ff` is 7.99:1 on the dark card and `#1668dc` is
 * 5.19:1 on white.
 */
const FOCUS_RING_COLOR: Record<ColorMode, string> = {
    dark: '#78b9ff',
    light: '#1668dc',
};

/**
 * Surface ladder, per scheme.
 *
 * Flat design: hierarchy comes from the background steps and the 1px line
 * below, never from elevation shadows. Ant Design's defaults already match
 * these values; they are pinned so a future algorithm change cannot drift the
 * ladder the contrast numbers are measured against.
 */
const ELEVATED_BACKGROUND: Record<ColorMode, string> = {
    dark: '#242424',
    light: '#ffffff',
};
const CONTAINER_BACKGROUND: Record<ColorMode, string> = {
    dark: '#1f1f1f',
    light: '#ffffff',
};
const LAYOUT_BACKGROUND: Record<ColorMode, string> = {
    dark: '#141414',
    light: '#f5f5f5',
};

/** Decorative 1px line that separates surfaces — never a control boundary. */
const SURFACE_LINE_COLOR: Record<ColorMode, string> = {
    dark: '#2e2e2e',
    light: '#e5e5e5',
};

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

/** System font stack — the design carries no bundled webfont. */
const FONT_FAMILY =
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Builds the global Ant Design theme for a colour scheme.
 *
 * The token layer implements the flat, measured design of #112 (phase 1):
 *
 * - **Brand blue split by scheme** — the `#2f7bff` seed dark / `#1668dc` light —
 *   because the seed the old theme used renders 2.58:1 on the dark card and
 *   cannot indicate state there. The dark algorithm derives `#2b6cdc` from the
 *   new seed: 3.38:1 as an indicator, and the solid primary button keeps its
 *   white label at 4.90:1.
 * - **One focus ring colour** — `colorPrimaryBorder` carries the focus ring on
 *   buttons and tabs (`outline`), and `Input.activeShadow` replaces the stock
 *   translucent halo with a solid 2px ring: alpha over a dark surface can
 *   never reach the 3:1 the stock halo composes to (1.34:1, #105). The light
 *   ring is the brand blue itself at 5.19:1 on white.
 * - **Flat surfaces** — all three shadow tokens are `none` and hierarchy is the
 *   pinned background ladder plus the 1px `colorBorderSecondary` line. No
 *   component keeps an elevation shadow, so no `Card`/`Modal`/`Select`
 *   component override is needed for it.
 * - **Control geometry** — control height 36, control radius 4, card radius 8,
 *   secondary text 13px, 1px lines, 2px focus line and the system font stack.
 *
 * The overrides that predate #112 stay and are still the WCAG AA corrections
 * Ant Design itself does not pass: description text (4.42:1), error text and
 * danger buttons (3.27:1 / 3.89:1), the selected tab label (3.55:1 / 4.10:1),
 * the control border (1.83:1 / 1.41:1) and placeholder text (2.24:1).
 *
 * Component overrides are only the ones that must apply to every instance:
 *
 * - `Button` — the label colour on a solid primary button, per scheme, plus the
 *   pre-existing danger label;
 * - `Tabs` — the idle and selected label colours, so selection reads as
 *   full-strength text against toned-down siblings (the ink bar follows
 *   `colorPrimary` on its own);
 * - `Input` — the solid focus ring shared by inputs, textareas and the select
 *   combobox.
 *
 * @param mode - The colour scheme to render.
 * @returns A `ConfigProvider` theme configuration.
 */
export const getAppTheme = (mode: ColorMode): ThemeConfig => ({
    algorithm: mode === 'dark' ? DARK_MODE_ALGORITHM : LIGHT_MODE_ALGORITHM,
    components: {
        Button: {
            dangerColor: DANGER_SOLID_TEXT_COLOR[mode],
            primaryColor: PRIMARY_SOLID_TEXT_COLOR[mode],
        },
        Input: {
            activeShadow: `0 0 0 2px ${FOCUS_RING_COLOR[mode]}`,
        },
        Tabs: {
            itemColor: DESCRIPTION_TEXT_COLOR[mode],
            itemSelectedColor: PRIMARY_TEXT_COLOR[mode],
        },
    },
    token: {
        borderRadius: 4,
        boxShadow: 'none',
        boxShadowSecondary: 'none',
        boxShadowTertiary: 'none',
        colorBgContainer: CONTAINER_BACKGROUND[mode],
        colorBgElevated: ELEVATED_BACKGROUND[mode],
        colorBgLayout: LAYOUT_BACKGROUND[mode],
        colorBorder: BORDER_COLOR[mode],
        colorBorderSecondary: SURFACE_LINE_COLOR[mode],
        colorError: ERROR_COLOR[mode],
        colorErrorActive: ERROR_ACTIVE_COLOR[mode],
        colorErrorHover: ERROR_HOVER_COLOR[mode],
        colorErrorText: ERROR_COLOR[mode],
        colorErrorTextActive: ERROR_ACTIVE_COLOR[mode],
        colorErrorTextHover: ERROR_HOVER_COLOR[mode],
        colorPrimary: PRIMARY_COLOR[mode],
        colorPrimaryBorder: FOCUS_RING_COLOR[mode],
        colorText: PRIMARY_TEXT_COLOR[mode],
        colorTextDescription: DESCRIPTION_TEXT_COLOR[mode],
        colorTextPlaceholder: PLACEHOLDER_TEXT_COLOR[mode],
        controlHeight: 36,
        fontFamily: FONT_FAMILY,
        fontSizeSM: 13,
        lineHeight: 1.55,
        lineWidth: 1,
        lineWidthFocus: 2,
        motionDurationFast: '0.1s',
        motionDurationMid: '0.2s',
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
