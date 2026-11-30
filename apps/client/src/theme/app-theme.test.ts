import { theme } from 'antd';
import { describe, expect, it } from 'vitest';

import { ColorMode, getAppTheme } from './app-theme';

/** WCAG relative luminance of a `#rrggbb` colour. */
const luminance = (color: string): number => {
    const channels = [1, 3, 5].map((offset) => {
        const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

/** WCAG contrast ratio between two colours. */
const contrast = (foreground: string, background: string): number => {
    const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
        (left, right) => right - left
    );
    return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Tokens the suite reads from the theme, per scheme.
 *
 * These are the pinned values of the token layer. The brand blue is *not*
 * read here: a seed `colorPrimary` is not the rendered colour, so the contrast
 * assertions resolve it with `resolvedTokenOf` instead.
 */
type ThemeToken =
    | 'boxShadow'
    | 'boxShadowSecondary'
    | 'boxShadowTertiary'
    | 'colorBorder'
    | 'colorError'
    | 'colorErrorActive'
    | 'colorErrorHover'
    | 'colorPrimaryBorder'
    | 'colorTextPlaceholder';

const tokenOf = (mode: ColorMode, name: ThemeToken): string => {
    const token: Record<string, unknown> = getAppTheme(mode).token ?? {};
    const value = token[name];
    if (typeof value !== 'string') {
        throw new Error(`missing ${name} token for ${mode}`);
    }
    return value;
};

/**
 * Resolves the tokens Ant Design actually renders for a scheme.
 *
 * Ant Design derives the effective primary from the seed, so the dark seed
 * `#2f7bff` renders as `#2b6cdc`. Contrast must be measured on the rendered
 * colour — the one the browser paints and axe evaluates.
 */
const resolvedTokenOf = (mode: ColorMode): ReturnType<typeof theme.getDesignToken> =>
    theme.getDesignToken(getAppTheme(mode));

/** Component-scoped token, such as `Button.primaryColor`, read as a string. */
const componentTokenOf = (mode: ColorMode, component: 'Button' | 'Input', name: string): string => {
    const tokens: Record<string, unknown> = {
        ...(getAppTheme(mode).components?.[component] ?? {}),
    };
    const value = tokens[name];
    if (typeof value !== 'string') {
        throw new Error(`missing ${component}.${name} token for ${mode}`);
    }
    return value;
};

/** Shape of `Input.activeShadow`: a 2px ring drawn in one solid colour. */
const FOCUS_RING_SHADOW = /^0 0 0 2px (#[0-9a-f]{6})$/;

/** The shadow tokens the flat design pins to `none`. */
const SHADOW_TOKENS = ['boxShadow', 'boxShadowSecondary', 'boxShadowTertiary'] as const;

describe('danger palette contrast', () => {
    it.each([
        { background: '#ffffff', label: 'light', mode: 'light' as const, solidText: '#ffffff' },
        { background: '#141414', label: 'dark', mode: 'dark' as const, solidText: '#141414' },
    ])(
        'keeps the $label danger palette readable as text and on the solid button',
        ({ background, mode, solidText }) => {
            const colors = [
                tokenOf(mode, 'colorError'),
                tokenOf(mode, 'colorErrorHover'),
                tokenOf(mode, 'colorErrorActive'),
            ];

            colors.forEach((color) => {
                expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
                expect(contrast(solidText, color)).toBeGreaterThanOrEqual(4.5);
            });
        }
    );
});

describe('form control contrast', () => {
    it.each([
        { background: '#141414', label: 'the dark layout', mode: 'dark' as const },
        { background: '#1f1f1f', label: 'the dark card', mode: 'dark' as const },
        { background: '#f5f5f5', label: 'the light layout', mode: 'light' as const },
        { background: '#ffffff', label: 'the light card', mode: 'light' as const },
    ])('keeps the control border at 3:1 on $label', ({ background, mode }) => {
        expect(contrast(tokenOf(mode, 'colorBorder'), background)).toBeGreaterThanOrEqual(3);
    });

    it.each([
        { background: '#f5f5f5', label: 'the light layout', mode: 'light' as const },
        { background: '#ffffff', label: 'the light card', mode: 'light' as const },
        { background: '#141414', label: 'the dark layout', mode: 'dark' as const },
        { background: '#1f1f1f', label: 'the dark card', mode: 'dark' as const },
    ])('keeps placeholder text at 4.5:1 on $label', ({ background, mode }) => {
        expect(contrast(tokenOf(mode, 'colorTextPlaceholder'), background)).toBeGreaterThanOrEqual(
            4.5
        );
    });
});

describe('focus ring contrast', () => {
    it.each([
        { background: '#1f1f1f', label: 'the dark card', mode: 'dark' as const },
        { background: '#141414', label: 'the dark layout', mode: 'dark' as const },
        { background: '#ffffff', label: 'the light card', mode: 'light' as const },
        { background: '#f5f5f5', label: 'the light layout', mode: 'light' as const },
    ])('keeps the focus ring at 3:1 on $label', ({ background, mode }) => {
        expect(contrast(tokenOf(mode, 'colorPrimaryBorder'), background)).toBeGreaterThanOrEqual(3);
    });
});

describe('brand blue as an indicator', () => {
    it.each([
        { background: '#1f1f1f', label: 'the dark card', mode: 'dark' as const },
        { background: '#ffffff', label: 'the light card', mode: 'light' as const },
    ])('keeps the rendered brand blue at 3:1 on $label', ({ background, mode }) => {
        expect(contrast(resolvedTokenOf(mode).colorPrimary, background)).toBeGreaterThanOrEqual(3);
    });
});

describe('primary button label contrast', () => {
    it.each([
        { label: 'dark', mode: 'dark' as const },
        { label: 'light', mode: 'light' as const },
    ])('keeps the $label primary button label at 4.5:1 on the rendered brand blue', ({ mode }) => {
        const label = componentTokenOf(mode, 'Button', 'primaryColor');

        expect(label).toBe('#ffffff');
        expect(contrast(label, resolvedTokenOf(mode).colorPrimary)).toBeGreaterThanOrEqual(4.5);
    });
});

describe('input focus ring', () => {
    it.each([
        { background: '#1f1f1f', label: 'the dark card', mode: 'dark' as const },
        { background: '#ffffff', label: 'the light card', mode: 'light' as const },
    ])('reuses the focus ring colour and keeps it at 3:1 on $label', ({ background, mode }) => {
        const [, ring = ''] =
            FOCUS_RING_SHADOW.exec(componentTokenOf(mode, 'Input', 'activeShadow')) ?? [];

        expect(ring).not.toBe('');
        expect(ring).toBe(tokenOf(mode, 'colorPrimaryBorder'));
        expect(contrast(ring, background)).toBeGreaterThanOrEqual(3);
    });
});

describe('flat surfaces', () => {
    it.each([
        { label: 'dark', mode: 'dark' as const },
        { label: 'light', mode: 'light' as const },
    ])('draws no elevation shadow in the $label scheme', ({ mode }) => {
        SHADOW_TOKENS.forEach((token) => {
            expect(tokenOf(mode, token)).toBe('none');
        });
    });
});
