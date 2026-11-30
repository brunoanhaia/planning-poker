import { COLOR_MODE_STORAGE_KEY } from '@planitpoker/shared';
import { expect, test, type Page } from '@playwright/test';

// The host may open in another locale, and the toggle labels are copy: pin the
// language every test starts from instead of inheriting it.
test.use({ locale: 'en-US' });

/** The colour schemes the application ships, each measured on its own. */
type ColorMode = 'dark' | 'light';

const COLOR_SCHEMES = ['dark', 'light'] as const satisfies readonly ColorMode[];

/**
 * Ant Design animates focus colours for ~200 ms; a measurement taken inside
 * that window reads the half-faded ring and reports a false contrast.
 */
const FOCUS_SETTLE_MS = 300;

/** WCAG 1.4.11 asks for 3:1 on a user-interface indicator. */
const MIN_FOCUS_CONTRAST = 3;

/** The design contract paints the ring as a 2px line. */
const MIN_FOCUS_WIDTH = 2;

/** Tab presses a sweep may spend before it gives up; the lobby wraps well below. */
const MAX_TAB_PRESSES = 80;

/** The lobby's display-name field, focused first so a name can be captured. */
const NAME_INPUT_SELECTOR = '#profile-display-name';

/** The active tab of the create/join switcher: the only one in the tab order. */
const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]';

/** The primary action of the create form, which owns the session title field. */
const PRIMARY_ACTION_SELECTOR = 'form:has(#create-session-title) button[type="submit"]';

/** The label the scheme toggle announces, which names the mode it switches to. */
const SCHEME_TOGGLE_LABEL: Record<ColorMode, string> = {
    dark: 'Switch to light mode',
    light: 'Switch to dark mode',
};

/** The control families the lobby exposes, which differ in where the ring is painted. */
type FocusIndicatorKind = 'button' | 'input' | 'tab';

/** A colour in the `rgb()`/`rgba()` space, with alpha in the 0–1 range. */
interface RgbaColor {
    r: number;
    g: number;
    b: number;
    a: number;
}

/** A measured focus indicator: where it is painted and how it reads. */
interface FocusIndicatorSample {
    /** Opaque surface behind the ring, formatted for the failure message. */
    background: string;
    /** Ring colour, composited over the surface, formatted for the failure message. */
    indicator: string;
    /** WCAG contrast ratio between the ring and the surface. */
    ratio: number;
    /** CSS property that carries the ring. */
    source: 'box-shadow' | 'outline';
    /** Ring thickness in px. */
    width: number;
}

/** Why an element has no indicator worth measuring. */
interface FocusIndicatorFailure {
    reason: string;
}

type FocusMeasurement = FocusIndicatorFailure | FocusIndicatorSample;

/**
 * Measures the focus indicator currently painted on `selector`.
 *
 * The page-side helpers travel with the callback because `page.evaluate` only
 * ships the function it is handed. The ring is painted outside the element's
 * own box (outline) or as an outer shadow, so the adjacent surface is the first
 * opaque ancestor background, with translucent layers composited in order.
 *
 * @param page - The page under test.
 * @param selector - Selector of the element that must hold the keyboard focus.
 * @param kind - Control family, which decides where the ring is painted.
 * @returns The measured ring, or the reason none could be measured.
 */
const measureFocusIndicator = async (
    page: Page,
    selector: string,
    kind: FocusIndicatorKind
): Promise<FocusMeasurement> =>
    page.evaluate(
        ({ selector: target, kind: indicatorKind }): FocusMeasurement => {
            /** Parses a computed `rgb()`/`rgba()` colour into its channels. */
            const parseColor = (value: string): RgbaColor | null => {
                const match = /^rgba?\(([^)]+)\)$/i.exec(value.trim());
                if (!match) {
                    return null;
                }
                const [red, green, blue, alpha = 1] = match[1]
                    .split(/[\s,/]+/)
                    .filter((part) => part.length > 0)
                    .map((part) => Number.parseFloat(part));
                if ([red, green, blue, alpha].some((channel) => Number.isNaN(channel))) {
                    return null;
                }
                return { r: red, g: green, b: blue, a: alpha };
            };

            /** Composites a translucent colour over the colour behind it. */
            const compositeOver = (top: RgbaColor, bottom: RgbaColor): RgbaColor => {
                const alpha = top.a + bottom.a * (1 - top.a);
                if (alpha === 0) {
                    return { r: 0, g: 0, b: 0, a: 0 };
                }
                const mix = (topChannel: number, bottomChannel: number): number =>
                    (topChannel * top.a + bottomChannel * bottom.a * (1 - top.a)) / alpha;
                return {
                    r: mix(top.r, bottom.r),
                    g: mix(top.g, bottom.g),
                    b: mix(top.b, bottom.b),
                    a: alpha,
                };
            };

            /** Splits a computed `box-shadow` into layers, ignoring commas inside colours. */
            const splitShadowLayers = (shadow: string): string[] => {
                const layers: string[] = [];
                let depth = 0;
                let start = 0;
                for (let index = 0; index < shadow.length; index += 1) {
                    const character = shadow[index];
                    if (character === '(') {
                        depth += 1;
                    } else if (character === ')') {
                        depth -= 1;
                    } else if (character === ',' && depth === 0) {
                        layers.push(shadow.slice(start, index));
                        start = index + 1;
                    }
                }
                layers.push(shadow.slice(start));
                return layers.map((layer) => layer.trim()).filter((layer) => layer.length > 0);
            };

            /**
             * Reads the ring layer of a computed `box-shadow`, if one is painted.
             *
             * Ant Design renders the input ring as `0 0 0 2px <colour>`: no
             * offset, no blur and a 2px spread. The most opaque ring wins when a
             * theme stacks several layers.
             */
            const readBoxShadowRing = (
                shadow: string
            ): { color: RgbaColor; width: number } | null => {
                if (!shadow || shadow === 'none') {
                    return null;
                }
                let best: { color: RgbaColor; width: number } | null = null;
                for (const layer of splitShadowLayers(shadow)) {
                    const colorMatch = /rgba?\([^)]*\)/i.exec(layer);
                    if (!colorMatch) {
                        continue;
                    }
                    const color = parseColor(colorMatch[0]);
                    if (!color || color.a === 0) {
                        continue;
                    }
                    const lengths = (
                        layer.replace(colorMatch[0], '').match(/-?\d*\.?\d+px/g) ?? []
                    ).map((length) => Number.parseFloat(length));
                    const offsetX = lengths[0] ?? 0;
                    const offsetY = lengths[1] ?? 0;
                    const blur = lengths[2] ?? 0;
                    const spread = lengths[3] ?? 0;
                    if (offsetX !== 0 || offsetY !== 0 || blur !== 0 || spread < 2) {
                        continue;
                    }
                    if (!best || color.a > best.color.a) {
                        best = { color, width: spread };
                    }
                }
                return best;
            };

            /** First opaque ancestor surface, with translucent layers composited in order. */
            const resolveBackground = (node: Element): RgbaColor => {
                const layers: RgbaColor[] = [];
                let current: Element | null = node.parentElement;
                while (current) {
                    const color = parseColor(window.getComputedStyle(current).backgroundColor);
                    if (color && color.a > 0) {
                        layers.push(color);
                        if (color.a >= 1) {
                            break;
                        }
                    }
                    current = current.parentElement;
                }
                let background: RgbaColor = { r: 255, g: 255, b: 255, a: 1 };
                for (let index = layers.length - 1; index >= 0; index -= 1) {
                    background = compositeOver(layers[index], background);
                }
                return background;
            };

            /** WCAG relative luminance of a colour. */
            const relativeLuminance = (color: RgbaColor): number => {
                const linear = (channel: number): number => {
                    const scaled = channel / 255;
                    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
                };
                return (
                    0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b)
                );
            };

            /** WCAG contrast ratio between two opaque colours. */
            const contrastRatio = (foreground: RgbaColor, background: RgbaColor): number => {
                const foregroundLuminance = relativeLuminance(foreground);
                const backgroundLuminance = relativeLuminance(background);
                const lighter = Math.max(foregroundLuminance, backgroundLuminance);
                const darker = Math.min(foregroundLuminance, backgroundLuminance);
                return (lighter + 0.05) / (darker + 0.05);
            };

            /** Formats a colour as `rgb(r, g, b)` for failure messages. */
            const formatColor = (color: RgbaColor): string =>
                `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`;

            const element = document.querySelector(target);
            if (!element) {
                return { reason: `no element matches ${target}` };
            }

            const style = window.getComputedStyle(element);
            const outlineWidth = Number.parseFloat(style.outlineWidth) || 0;
            const outlineColor = parseColor(style.outlineColor);
            const outline =
                style.outlineStyle !== 'none' && outlineWidth > 0 && outlineColor
                    ? { color: outlineColor, source: 'outline' as const, width: outlineWidth }
                    : null;

            const shadowRing = readBoxShadowRing(style.boxShadow);
            const shadow = shadowRing
                ? {
                      color: shadowRing.color,
                      source: 'box-shadow' as const,
                      width: shadowRing.width,
                  }
                : null;

            // Inputs replace the outline with their own shadow ring; buttons and
            // tabs are drawn by Ant Design's shared focus outline.
            const indicator = indicatorKind === 'input' ? (shadow ?? outline) : (outline ?? shadow);
            if (!indicator || indicator.color.a === 0) {
                return { reason: 'no focus outline or box-shadow ring is painted' };
            }

            const background = resolveBackground(element);
            const composited = compositeOver(indicator.color, background);
            return {
                background: formatColor(background),
                indicator: formatColor(composited),
                ratio: contrastRatio(composited, background),
                source: indicator.source,
                width: indicator.width,
            };
        },
        { kind, selector }
    );

/**
 * Presses Tab until the keyboard focus lands on `selector`.
 *
 * `:focus-visible` only matches after a keyboard interaction, so the spec
 * reaches every control by tabbing rather than by calling `.focus()`, which
 * would leave the browser in pointer modality.
 *
 * @param page - The page under test.
 * @param selector - Selector the focused element must match.
 */
const tabTo = async (page: Page, selector: string): Promise<void> => {
    for (let presses = 0; presses < MAX_TAB_PRESSES; presses += 1) {
        const isFocused = await page.evaluate(
            (target) => document.activeElement?.matches(target) ?? false,
            selector
        );
        if (isFocused) {
            return;
        }
        await page.keyboard.press('Tab');
    }
    throw new Error(`Tab focus never reached ${selector} after ${MAX_TAB_PRESSES} presses`);
};

/**
 * Waits out Ant Design's control transitions so the ring is measured settled.
 *
 * @param page - The page under test.
 */
const settleFocus = async (page: Page): Promise<void> => {
    await page.waitForTimeout(FOCUS_SETTLE_MS);
};

/**
 * Asserts the focused control paints a ring that clears WCAG 1.4.11.
 *
 * @param page - The page under test.
 * @param scheme - Colour scheme under test, used in failure messages.
 * @param label - Human readable name of the control.
 * @param selector - Selector of the element that holds the keyboard focus.
 * @param kind - Control family, which decides where the ring is painted.
 */
const expectFocusIndicator = async (
    page: Page,
    scheme: ColorMode,
    label: string,
    selector: string,
    kind: FocusIndicatorKind
): Promise<void> => {
    const measurement = await measureFocusIndicator(page, selector, kind);
    if ('reason' in measurement) {
        throw new Error(`${scheme}/${label}: ${measurement.reason}`);
    }

    expect(
        measurement.width,
        `${scheme}/${label}: focus ${measurement.source} width is ${measurement.width}px, expected >= ${MIN_FOCUS_WIDTH}px`
    ).toBeGreaterThanOrEqual(MIN_FOCUS_WIDTH);

    expect(
        measurement.ratio,
        `${scheme}/${label}: focus ring ${measurement.indicator} on ${measurement.background} = ${measurement.ratio.toFixed(2)}:1, expected >= ${MIN_FOCUS_CONTRAST}`
    ).toBeGreaterThanOrEqual(MIN_FOCUS_CONTRAST);
};

test.describe('Design token focus indicators', () => {
    for (const scheme of COLOR_SCHEMES) {
        test(`keeps the ${scheme} focus indicators above 3:1 on the lobby`, async ({ page }) => {
            await page.addInitScript(([key, mode]) => localStorage.setItem(key, mode), [
                COLOR_MODE_STORAGE_KEY,
                scheme,
            ] as const);
            await page.goto('/');

            await expect(page.getByRole('heading', { name: 'Planit Poker Real-Time' })).toBeVisible(
                {
                    timeout: 10000,
                }
            );
            // The toggle names the scheme it switches to, which proves the stored
            // mode was applied before any colour is measured.
            await expect(
                page.getByRole('button', { name: SCHEME_TOGGLE_LABEL[scheme] })
            ).toBeVisible();

            await tabTo(page, NAME_INPUT_SELECTOR);
            await settleFocus(page);
            await expectFocusIndicator(page, scheme, 'input', NAME_INPUT_SELECTOR, 'input');

            // The primary action stays disabled, and out of the tab order, until a
            // display name is captured.
            await page.keyboard.type('Focus Tester');
            await expect(page.locator(PRIMARY_ACTION_SELECTOR)).toBeEnabled();

            await tabTo(page, ACTIVE_TAB_SELECTOR);
            await settleFocus(page);
            await expectFocusIndicator(page, scheme, 'tab', ACTIVE_TAB_SELECTOR, 'tab');

            await tabTo(page, PRIMARY_ACTION_SELECTOR);
            await settleFocus(page);
            await expectFocusIndicator(page, scheme, 'button', PRIMARY_ACTION_SELECTOR, 'button');
        });
    }
});
