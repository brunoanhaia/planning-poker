import { expect, test, type Page } from '@playwright/test';

/**
 * Theme gate for the MUI replatform (#112).
 *
 * The unit suite pins the palette pairs from the theme object; this spec pins
 * what the browser actually paints: the focus ring on a button, an input and a
 * tab, plus the primary label contrast, in both schemes. It measures the
 * rendered style after the MUI transitions settle — reading mid-transition
 * reports `outline: none` and produces a false pass.
 */

const FOCUS_SETTLE_MS = 300;
const RING_MIN_CONTRAST = 3;
const TEXT_MIN_CONTRAST = 4.5;

/** Schemes, the surface behind the lobby controls, and the focus ring colour. */
const SCHEMES = [
    {
        background: [31, 31, 31],
        label: 'dark',
        mode: 'dark',
        ring: [113, 113, 122],
        surface: [24, 24, 27],
    },
    {
        background: [255, 255, 255],
        label: 'light',
        mode: 'light',
        ring: [113, 113, 122],
        surface: [255, 255, 255],
    },
] as const;

/** WCAG relative luminance of an rgb triplet. */
const luminance = ([red, green, blue]: readonly number[]): number => {
    const channel = (value: number) => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
};

/** WCAG contrast ratio between two rgb triplets. */
const contrast = (a: readonly number[], b: readonly number[]): number => {
    const [lighter, darker] = [luminance(a), luminance(b)].sort((left, right) => right - left);
    return (lighter + 0.05) / (darker + 0.05);
};

/** Parses `rgb(r, g, b)` / `rgba(r, g, b, a)` into a triplet, ignoring alpha. */
const parseColor = (value: string): number[] => {
    const match = value.match(/rgba?\(([^)]+)\)/);
    return match
        ? match[1]
              .split(',')
              .map((part) => Number.parseFloat(part))
              .slice(0, 3)
        : [0, 0, 0];
};

/** Opens the lobby in one scheme. */
const openLobby = async (page: Page, mode: string): Promise<void> => {
    await page.addInitScript((scheme) => {
        localStorage.setItem('planit_theme', scheme);
        localStorage.setItem('planit_language', 'en');
    }, mode);
    await page.goto('/');
};

/** Presses Tab until the focused element matches the selector, then settles. */
const tabTo = async (page: Page, selector: string): Promise<void> => {
    for (let attempt = 0; attempt < 80; attempt += 1) {
        await page.keyboard.press('Tab');
        const reached = await page.evaluate(
            (target) => document.activeElement?.matches(target) ?? false,
            selector
        );
        if (reached) {
            await page.waitForTimeout(FOCUS_SETTLE_MS);
            return;
        }
    }
    throw new Error(`keyboard focus never reached ${selector}`);
};

/** Reads the focused element's outline as a width and a colour triplet.
 *  MUI keeps the real input inside the visible field, so the ring is measured
 *  on the ancestor that paints it when one is given. */
const readOutline = async (page: Page, ancestorSelector?: string) =>
    page.evaluate((selector) => {
        const active = document.activeElement as Element;
        const target = selector ? (active.closest(selector) ?? active) : active;
        const style = getComputedStyle(target);
        const parsed = style.outlineColor.match(/rgba?\(([^)]+)\)/);
        return {
            color: parsed ? parsed[1].split(',').map(Number).slice(0, 3) : null,
            style: style.outlineStyle,
            width: Number.parseFloat(style.outlineWidth),
        };
    }, ancestorSelector);

/** Creates a room from the lobby, so the navbar switch is rendered. */
const enterRoom = async (page: Page): Promise<void> => {
    await page.locator('#profile-display-name').fill('Ring');
    await page.getByRole('button', { name: /^Enter Room$/ }).click();
    await page
        .getByText(/^Room: /)
        .first()
        .waitFor();
};

test.describe('MUI theme tokens', () => {
    for (const scheme of SCHEMES) {
        test(`paints a visible focus ring in the ${scheme.label} scheme`, async ({ page }) => {
            await openLobby(page, scheme.mode);

            await tabTo(page, '#profile-display-name');
            const input = await readOutline(page, '.MuiOutlinedInput-root');
            expect(input.style).toBe('solid');
            expect(input.width).toBeGreaterThanOrEqual(2);
            expect(
                contrast(input.color ?? [0, 0, 0], scheme.background),
                `${scheme.label}/input ring ${input.color} on ${scheme.background}`
            ).toBeGreaterThanOrEqual(RING_MIN_CONTRAST);

            await tabTo(page, '[role="tab"][aria-selected="true"]');
            const tab = await readOutline(page);
            expect(tab.style).toBe('solid');
            expect(tab.width).toBeGreaterThanOrEqual(2);
            expect(
                contrast(tab.color ?? [0, 0, 0], scheme.background),
                `${scheme.label}/tab ring ${tab.color} on ${scheme.background}`
            ).toBeGreaterThanOrEqual(RING_MIN_CONTRAST);
        });

        test(`paints the switch ring on its track in the ${scheme.label} scheme`, async ({
            page,
        }) => {
            await openLobby(page, scheme.mode);
            await enterRoom(page);

            await tabTo(page, '[role="switch"]');
            const ring = await readOutline(page, '.MuiSwitch-root');
            expect(ring.style).toBe('solid');
            expect(ring.width).toBeGreaterThanOrEqual(2);
            expect(
                contrast(ring.color ?? [0, 0, 0], scheme.surface),
                `${scheme.label}/switch ring ${ring.color} on ${scheme.surface}`
            ).toBeGreaterThanOrEqual(RING_MIN_CONTRAST);
        });

        test(`replaces the focus ripple with the ring in the ${scheme.label} scheme`, async ({
            page,
        }) => {
            await openLobby(page, scheme.mode);

            // Material marks keyboard focus with a persistent ripple disc. On a
            // wide action it leaves the ends bare, so the theme keeps only the
            // ring; a pointer press must still ripple.
            await tabTo(page, '[aria-label^="Select avatar"]');
            const focusRipples = await page.evaluate(
                () =>
                    document.activeElement?.querySelectorAll('.MuiTouchRipple-ripple').length ?? -1
            );
            expect(focusRipples).toBe(0);

            const avatar = page.getByRole('button', { name: /^Select avatar/ }).first();
            await avatar.hover();
            await page.mouse.down();
            await page.waitForTimeout(150);
            const pressRipples = await avatar.evaluate(
                (element) => element.querySelectorAll('.MuiTouchRipple-ripple').length
            );
            await page.mouse.up();
            expect(pressRipples).toBeGreaterThan(0);
        });

        test(`keeps the primary action label readable in the ${scheme.label} scheme`, async ({
            page,
        }) => {
            await openLobby(page, scheme.mode);

            // The primary action is disabled until the profile has a name; the
            // disabled palette is a different pair and is not what this gate
            // pins.
            await page.locator('#profile-display-name').fill('Alex');

            const submit = page.getByRole('button', { name: /^Enter Room$/ });
            await expect(submit).toBeEnabled();
            // The button transitions out of the disabled palette; read the
            // settled style, not a mid-transition blend.
            await page.waitForTimeout(FOCUS_SETTLE_MS);
            const metrics = await submit.evaluate((element) => {
                const style = getComputedStyle(element);
                return { background: style.backgroundColor, color: style.color };
            });

            const ratio = contrast(parseColor(metrics.color), parseColor(metrics.background));
            expect(
                ratio,
                `${scheme.label}/primary label ${metrics.color} on ${metrics.background}`
            ).toBeGreaterThanOrEqual(TEXT_MIN_CONTRAST);
        });
    }
});
