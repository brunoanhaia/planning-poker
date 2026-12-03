import { createTheme, Theme } from '@mui/material/styles';
import { COLOR_MODE_STORAGE_KEY } from '@planitpoker/shared';

/** The colour schemes the application can be rendered in. */
export type ColorMode = 'dark' | 'light';

export { COLOR_MODE_STORAGE_KEY };

/**
 * The MUI theme for one colour scheme.
 *
 * This is the replatform contract from #112 (direction A): native MUI — its
 * elevation, ripple and `CssBaseline` stay — wearing the faithful shadcn dark
 * theme. Primary is the light neutral, so the primary button is white with dark
 * text; colour lives only in data (charts, role chips, semantic states).
 *
 * Every value here was measured on the prototype before it was written down:
 * the CTA pair reads 15.25:1, muted text 7.05:1, the focus ring 3.54:1, and the
 * switch reads 16.97:1 on / 5.81:1 off. The design-tokens e2e spec pins those
 * pairs, so a silent regression fails CI.
 */

/** shadcn dark palette (oklch translated to hex), per scheme. */
const PALETTE = {
    dark: {
        background: '#09090b',
        border: 'rgba(250, 250, 250, 0.10)',
        card: '#18181b',
        destructive: '#f87171',
        foreground: '#fafafa',
        input: '#6b6b6b',
        mutedForeground: '#a1a1aa',
        primary: '#fafafa',
        primaryForeground: '#18181b',
        ring: '#71717a',
        secondary: '#27272a',
        success: '#4ade80',
        warning: '#facc15',
    },
    light: {
        background: '#fafafa',
        border: 'rgba(9, 9, 11, 0.10)',
        card: '#ffffff',
        destructive: '#b91c1c',
        foreground: '#18181b',
        input: '#8c8c8c',
        mutedForeground: '#6b6b6b',
        primary: '#18181b',
        primaryForeground: '#fafafa',
        ring: '#71717a',
        secondary: '#f4f4f5',
        success: '#15803d',
        warning: '#b45309',
    },
} as const;

/**
 * The chart ramp, per scheme — the only place colour is allowed to be
 * expressive. The light scheme needs the 600/700 tones: the dark ramp measures
 * 1.53:1–2.77:1 on white, below the 3:1 a data mark needs.
 */
const CHART_COLORS: Record<ColorMode, readonly string[]> = {
    dark: ['#60a5fa', '#4ade80', '#facc15', '#c084fc', '#f87171'],
    light: ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#dc2626'],
};

/** The quiet elevation shared by cards and raised surfaces. */
const QUIET_SHADOW = '0 1px 3px 0 rgba(0, 0, 0, 0.4)';

/**
 * Builds the application theme for a colour scheme.
 *
 * @param mode - The colour scheme to render.
 * @returns The MUI theme consumed by the root `ThemeProvider`.
 */
export const createAppTheme = (mode: ColorMode): Theme => {
    const palette = PALETTE[mode];
    const isDark = mode === 'dark';

    return createTheme({
        palette: {
            action: {
                hover: isDark ? 'rgba(250, 250, 250, 0.06)' : 'rgba(9, 9, 11, 0.04)',
                selected: isDark ? 'rgba(250, 250, 250, 0.10)' : 'rgba(9, 9, 11, 0.06)',
            },
            background: { default: palette.background, paper: palette.card },
            divider: palette.border,
            error: { contrastText: palette.background, main: palette.destructive },
            info: { contrastText: palette.background, main: CHART_COLORS[mode][0] },
            mode,
            primary: { contrastText: palette.primaryForeground, main: palette.primary },
            secondary: { contrastText: palette.foreground, main: palette.secondary },
            success: { contrastText: palette.background, main: palette.success },
            text: { primary: palette.foreground, secondary: palette.mutedForeground },
            warning: { contrastText: palette.background, main: palette.warning },
        },
        shape: { borderRadius: 8 },
        typography: {
            // A compact scale. The interface is dense — roster rows, vote
            // cards, statistics, dialogs — and MUI's stock sizes ran about a
            // step larger than the previous UI, which made every screen feel
            // oversized. Line heights stay relative, so they shrink with the
            // font.
            body1: { fontSize: '0.875rem' }, // 14px
            body2: { fontSize: '0.8125rem' }, // 13px
            button: { fontSize: '0.8125rem', fontWeight: 500, textTransform: 'none' }, // 13px
            h4: { fontSize: '1.625rem' }, // 26px
            h5: { fontSize: '1.25rem' }, // 20px
            h6: { fontSize: '1.0625rem' }, // 17px
            fontFamily: '"Inter Variable", "Inter", "Helvetica", "Arial", sans-serif',
            overline: { color: palette.mutedForeground, letterSpacing: '0.08em' },
            subtitle1: { fontSize: '0.875rem' }, // 14px
            subtitle2: { fontSize: '0.8125rem' }, // 13px
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    // MUI paints no focus ring on buttons by default (Material
                    // relies on the ripple), which would leave keyboard users
                    // with no visible focus anywhere. One rule, one ring, in
                    // both schemes — the same measured colour the token table
                    // pins at 3.54:1 (dark) and 4.88:1 (light). The !important
                    // is required: ButtonBase declares `outline: 0` on :focus
                    // with higher specificity than a plain universal selector.
                    '*:focus-visible': {
                        outline: `2px solid ${palette.ring} !important`,
                        outlineOffset: 2,
                    },
                    // The ring belongs on the control's visible box, not on the
                    // raw input MUI keeps inside it: an outline on the inner
                    // input draws a second box over the field border (straight
                    // through a floating label), and on the switch it draws a
                    // 72px rectangle around a 40px track. The wrapper and the
                    // switch root carry the same measured ring instead.
                    '.MuiOutlinedInput-root :focus-visible': {
                        outline: 'none !important',
                    },
                    '.MuiOutlinedInput-root:has(:focus-visible)': {
                        outline: `2px solid ${palette.ring} !important`,
                        outlineOffset: 2,
                    },
                    '.MuiSwitch-root :focus-visible': {
                        outline: 'none !important',
                    },
                    '.MuiSwitch-root:has(.MuiSwitch-switchBase.Mui-focusVisible)': {
                        borderRadius: '999px',
                        outline: `2px solid ${palette.ring} !important`,
                        outlineOffset: 2,
                    },
                },
            },
            MuiAlert: {
                styleOverrides: {
                    root: {
                        // The action is one flex item in the banner's row, and
                        // a fixed-height button cannot hold a wrapped label: on
                        // a narrow panel it shrank to two lines and spilled out
                        // of its own border. Let the action take a row of its
                        // own instead of squeezing the label.
                        flexWrap: 'wrap',
                        rowGap: 8,
                    },
                    action: ({ theme }) => ({
                        // Centred against the message when sharing its row,
                        // pushed right when wrapped onto the next one.
                        alignItems: 'center',
                        alignSelf: 'center',
                        marginLeft: 'auto',
                        marginRight: 0,
                        paddingTop: 0,
                        // A phone banner stacks its action on a full-width row
                        // of its own, so the action button can fill it instead
                        // of floating label-sized in the middle.
                        [theme.breakpoints.down('sm')]: {
                            alignSelf: 'stretch',
                            flexBasis: '100%',
                            marginLeft: 0,
                            paddingLeft: 0,
                        },
                    }),
                },
            },
            MuiDialogActions: {
                styleOverrides: {
                    // A phone dialog stacks its actions full width: two
                    // half-width targets in a narrow footer are harder to hit
                    // than two rows, and no label has to shrink to fit beside
                    // its neighbour. MUI's default is a wrapped right-aligned
                    // row, with the gutter as a left margin between siblings.
                    root: ({ theme }) => ({
                        [theme.breakpoints.down('sm')]: {
                            '& > :not(style) ~ :not(style)': {
                                marginLeft: 0,
                                marginTop: 8,
                            },
                            alignItems: 'stretch',
                            flexDirection: 'column',
                        },
                    }),
                },
            },
            MuiButton: {
                // Material marks keyboard focus with a persistent ripple, a
                // translucent disc sized to the button. On a full-width action
                // it leaves two bare ends and reads as a broken highlight, and
                // the theme already paints a focus ring on every control. Only
                // the focus ripple goes; clicking still ripples.
                defaultProps: { disableFocusRipple: true },
                styleOverrides: {
                    root: { paddingInline: 16 },
                },
                variants: [
                    {
                        props: { color: 'primary', variant: 'contained' },
                        style: {
                            '&:hover': { backgroundColor: isDark ? '#e4e4e7' : '#27272a' },
                            backgroundColor: palette.primary,
                            boxShadow: QUIET_SHADOW,
                            color: palette.primaryForeground,
                        },
                    },
                    {
                        props: { variant: 'outlined' },
                        style: {
                            '&:hover': {
                                backgroundColor: isDark
                                    ? 'rgba(250, 250, 250, 0.06)'
                                    : 'rgba(9, 9, 11, 0.04)',
                                borderColor: isDark
                                    ? 'rgba(250, 250, 250, 0.25)'
                                    : 'rgba(9, 9, 11, 0.25)',
                            },
                            borderColor: palette.input,
                            color: palette.foreground,
                        },
                    },
                    {
                        props: { variant: 'text' },
                        style: { color: palette.mutedForeground },
                    },
                ],
            },
            MuiIconButton: {
                // Same trade as MuiButton: the ring replaces the focus ripple.
                defaultProps: { disableFocusRipple: true },
            },
            MuiCard: {
                styleOverrides: {
                    root: { border: `1px solid ${palette.border}`, boxShadow: QUIET_SHADOW },
                },
            },
            MuiChip: {
                styleOverrides: {
                    colorError: {
                        backgroundColor: 'rgba(248, 113, 113, 0.12)',
                        border: '1px solid rgba(248, 113, 113, 0.35)',
                        color: palette.destructive,
                    },
                    colorSuccess: {
                        backgroundColor: 'rgba(74, 222, 128, 0.12)',
                        border: '1px solid rgba(74, 222, 128, 0.35)',
                        color: palette.success,
                    },
                    colorWarning: {
                        backgroundColor: 'rgba(250, 204, 21, 0.12)',
                        border: '1px solid rgba(250, 204, 21, 0.35)',
                        color: palette.warning,
                    },
                    root: {
                        backgroundColor: palette.secondary,
                        border: `1px solid ${palette.border}`,
                        color: palette.mutedForeground,
                        fontWeight: 500,
                    },
                },
            },
            MuiLinearProgress: {
                styleOverrides: {
                    bar: { backgroundColor: palette.primary },
                    root: { backgroundColor: palette.secondary, borderRadius: 4 },
                },
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    notchedOutline: { borderColor: palette.input },
                    root: {
                        backgroundColor: isDark
                            ? 'rgba(250, 250, 250, 0.03)'
                            : 'rgba(9, 9, 11, 0.02)',
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    outlined: { borderColor: palette.border },
                    root: {
                        backgroundImage: isDark
                            ? 'linear-gradient(rgba(250, 250, 250, 0.02), rgba(250, 250, 250, 0))'
                            : 'none',
                    },
                },
            },
            MuiSwitch: {
                styleOverrides: {
                    // MUI 9 paints the checked thumb from the base's `currentColor`
                    // and the checked track from a sibling rule
                    // (`.Mui-checked + .MuiSwitch-track`), so both state colours
                    // are set on the base/track exactly as the library does.
                    // Measured: on 16.97:1, off 5.81:1 (dark).
                    root: {
                        '& .Mui-checked': { color: palette.primaryForeground },
                        '& .Mui-checked + .MuiSwitch-track': {
                            backgroundColor: palette.primary,
                            opacity: 1,
                        },
                        '& .MuiSwitch-track': {
                            backgroundColor: palette.secondary,
                            border: `1px solid ${palette.border}`,
                            opacity: 1,
                        },
                    },
                },
            },
            MuiTab: {
                // The underline and the shared focus ring already mark the
                // active tab; the ripple only adds a moving disc on focus.
                defaultProps: { disableFocusRipple: true },
            },
            MuiTabs: {
                styleOverrides: {
                    indicator: { backgroundColor: palette.primary, height: 2, opacity: 0.9 },
                },
            },
        },
    });
};

export { CHART_COLORS };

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
