import { describe, expect, it } from 'vitest';

import { CHART_COLORS, createAppTheme } from './theme';

type AppTheme = ReturnType<typeof createAppTheme>;

/** The two schemes and the surfaces they render on. */
const MODES = [
    { container: '#18181b', label: 'dark', layout: '#09090b', mode: 'dark' as const },
    { container: '#ffffff', label: 'light', layout: '#fafafa', mode: 'light' as const },
];

/** Every surface text and borders sit on, per scheme. */
const SURFACES = MODES.flatMap(({ container, label, layout, mode }) => [
    { color: container, label: `${label} container`, mode },
    { color: layout, label: `${label} layout`, mode },
]);

type Rgba = { readonly a: number; readonly b: number; readonly g: number; readonly r: number };

const HEX_PATTERN = /^#([0-9a-f]{6})$/i;
const RGBA_PATTERN = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;

/** Parses the `#rrggbb` and `rgba()` forms the theme uses. */
const parseColor = (color: string): Rgba => {
    const hex = HEX_PATTERN.exec(color.trim());
    if (hex) {
        const value = Number.parseInt(hex[1], 16);
        return { a: 1, b: value & 0xff, g: (value >> 8) & 0xff, r: (value >> 16) & 0xff };
    }

    const rgba = RGBA_PATTERN.exec(color.trim());
    if (rgba) {
        return {
            a: rgba[4] === undefined ? 1 : Number.parseFloat(rgba[4]),
            b: Number.parseInt(rgba[3], 10),
            g: Number.parseInt(rgba[2], 10),
            r: Number.parseInt(rgba[1], 10),
        };
    }

    throw new Error(`unsupported colour: ${color}`);
};

/** Formats colour channels as an opaque `#rrggbb` value. */
const toHex = ({ b, g, r }: Rgba): string =>
    `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;

/** Flattens a possibly translucent foreground over an opaque background. */
const composite = (foreground: string, background: string): string => {
    const top = parseColor(foreground);
    const bottom = parseColor(background);
    if (bottom.a !== 1) {
        throw new Error(`background must be opaque: ${background}`);
    }

    const mix = (channel: 'b' | 'g' | 'r'): number =>
        top[channel] * top.a + bottom[channel] * (1 - top.a);

    return toHex({ a: 1, b: mix('b'), g: mix('g'), r: mix('r') });
};

/** WCAG relative luminance of a `#rrggbb` or `rgba()` colour. */
const luminance = (color: string): number => {
    const channel = (value: number): number => {
        const normalised = value / 255;
        return normalised <= 0.03928 ? normalised / 12.92 : ((normalised + 0.055) / 1.055) ** 2.4;
    };

    const { b, g, r } = parseColor(color);
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/** WCAG contrast ratio, compositing any foreground alpha over the background. */
const contrast = (foreground: string, background: string): number => {
    const [lighter, darker] = [
        luminance(composite(foreground, background)),
        luminance(background),
    ].sort((left, right) => right - left);
    return (lighter + 0.05) / (darker + 0.05);
};

/** Reads a component's style overrides, narrowed to a record of plain MUI rules. */
const overridesOf = (theme: AppTheme, component: string): Record<string, unknown> => {
    const components = theme.components as unknown as
        Record<string, { styleOverrides?: Record<string, unknown> } | undefined> | undefined;
    const overrides = components?.[component]?.styleOverrides;
    if (!overrides) {
        throw new Error(`missing ${component} style overrides`);
    }
    return overrides;
};

/** Narrows a style rule to a record so its properties can be read. */
const ruleOf = (value: unknown, label: string): Record<string, unknown> => {
    if (typeof value !== 'object' || value === null) {
        throw new Error(`missing ${label} rule`);
    }
    return value as Record<string, unknown>;
};

/** Reads one colour out of a style rule. */
const colorIn = (value: unknown, property: string, label: string): string => {
    const color = ruleOf(value, label)[property];
    if (typeof color !== 'string') {
        throw new Error(`missing ${label} ${property} colour`);
    }
    return color;
};

describe('MUI theme contrast (direction A)', () => {
    it.each(MODES)('keeps the primary call to action readable in the $label scheme', ({ mode }) => {
        const { primary } = createAppTheme(mode).palette;

        expect(contrast(primary.contrastText, primary.main)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(SURFACES)('keeps muted text at 4.5:1 on the $label', ({ color, mode }) => {
        const { text } = createAppTheme(mode).palette;

        expect(contrast(text.secondary, color)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(MODES)(
        'paints the tab indicator in the primary colour in the $label scheme',
        ({ container, mode }) => {
            const theme = createAppTheme(mode);
            const indicator = ruleOf(overridesOf(theme, 'MuiTabs').indicator, 'MuiTabs indicator');
            const color = colorIn(indicator, 'backgroundColor', 'MuiTabs indicator');

            expect(color).toBe(theme.palette.primary.main);
            expect(contrast(color, container)).toBeGreaterThanOrEqual(3);
        }
    );

    it.each(SURFACES)('keeps the control border at 3:1 on the $label', ({ color, mode }) => {
        const overrides = overridesOf(createAppTheme(mode), 'MuiOutlinedInput');
        const border = colorIn(
            overrides.notchedOutline,
            'borderColor',
            'MuiOutlinedInput notchedOutline'
        );

        expect(contrast(border, color)).toBeGreaterThanOrEqual(3);
    });

    it.each(MODES)('keeps both switch states distinguishable in the $label scheme', ({ mode }) => {
        const theme = createAppTheme(mode);
        const root = ruleOf(overridesOf(theme, 'MuiSwitch').root, 'MuiSwitch root');
        const checkedThumb = colorIn(root['& .Mui-checked'], 'color', 'MuiSwitch checked');
        const checkedTrack = colorIn(
            root['& .Mui-checked + .MuiSwitch-track'],
            'backgroundColor',
            'MuiSwitch checked track'
        );
        const uncheckedTrack = colorIn(
            root['& .MuiSwitch-track'],
            'backgroundColor',
            'MuiSwitch track'
        );

        expect(contrast(checkedThumb, checkedTrack)).toBeGreaterThanOrEqual(3);
        expect(contrast(theme.palette.primary.main, uncheckedTrack)).toBeGreaterThanOrEqual(3);
    });

    it.each(MODES)(
        'keeps the semantic chips readable in the $label scheme',
        ({ container, mode }) => {
            const overrides = overridesOf(createAppTheme(mode), 'MuiChip');

            for (const key of ['colorSuccess', 'colorError', 'colorWarning'] as const) {
                const label = `MuiChip ${key}`;
                const text = colorIn(overrides[key], 'color', label);
                const surface = composite(
                    colorIn(overrides[key], 'backgroundColor', label),
                    container
                );

                expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
            }
        }
    );

    it.each(MODES)('ships five chart colours per scheme', ({ mode }) => {
        expect(CHART_COLORS[mode]).toHaveLength(5);
    });

    it.each(MODES)(
        'keeps every chart colour at 3:1 on the $label container',
        ({ container, mode }) => {
            CHART_COLORS[mode].forEach((color) => {
                expect(contrast(color, container)).toBeGreaterThanOrEqual(3);
            });
        }
    );
});
