import { expect, test } from '@playwright/test';
import { createRoom } from './support/room-session';

test.describe('Content Stress', () => {
    test('the lobby primary action stays on one line at 320 px in every locale', async ({
        browser,
    }) => {
        for (const locale of ['en-US', 'pt-BR', 'es-ES']) {
            const context = await browser.newContext({
                locale,
                viewport: { height: 640, width: 320 },
            });
            try {
                const page = await context.newPage();
                await page.goto('/');

                const submit = page.getByRole('button', {
                    name: /^(Enter Room|Entrar na Sala|Entrar en la Sala)$/i,
                });
                await expect(submit).toBeVisible();

                const metrics = await submit.evaluate((element) => ({
                    clientWidth: element.clientWidth,
                    height: element.getBoundingClientRect().height,
                    scrollWidth: element.scrollWidth,
                }));
                expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
                // One line, never a second row, at the one height AppButton
                // pins for every action in the app (36px is above the 24px
                // WCAG 2.5.8 minimum).
                expect(metrics.height).toBe(36);

                const content = submit
                    .locator('span')
                    .filter({ hasText: /^(Enter Room|Entrar na Sala|Entrar en la Sala)$/i })
                    .first();
                const contentMetrics = await content.evaluate((element) => ({
                    clientWidth: element.clientWidth,
                    scrollWidth: element.scrollWidth,
                    textOverflow: getComputedStyle(element).textOverflow,
                    whiteSpace: getComputedStyle(element).whiteSpace,
                }));
                expect(contentMetrics.textOverflow).toBe('ellipsis');
                expect(contentMetrics.whiteSpace).toBe('nowrap');
                // Every shipped locale uses the same short concept, so the
                // label fits instead of being hidden.
                expect(contentMetrics.scrollWidth).toBeLessThanOrEqual(
                    contentMetrics.clientWidth + 1
                );

                const box = await submit.boundingBox();
                expect(box).not.toBeNull();
                if (box) {
                    expect(box.width).toBeLessThanOrEqual(320);
                }

                await expect
                    .poll(async () =>
                        page.evaluate(
                            () =>
                                document.documentElement.scrollWidth <=
                                document.documentElement.clientWidth
                        )
                    )
                    .toBe(true);

                // A future translation may be longer than the current short
                // labels. Prove the one-line contract still holds: the label is
                // ellipsized inside the button and the button does not grow.
                const longLabel = await content.evaluate((element) => {
                    element.textContent =
                        'A much longer translated label that cannot fit on 320 px';
                    return {
                        buttonHeight: element.closest('button')?.getBoundingClientRect().height,
                        clientWidth: element.clientWidth,
                        scrollWidth: element.scrollWidth,
                        textOverflow: getComputedStyle(element).textOverflow,
                        whiteSpace: getComputedStyle(element).whiteSpace,
                    };
                });
                expect(longLabel.textOverflow).toBe('ellipsis');
                expect(longLabel.whiteSpace).toBe('nowrap');
                expect(longLabel.scrollWidth).toBeGreaterThan(longLabel.clientWidth);
                expect(longLabel.buttonHeight).toBeLessThanOrEqual(46);
            } finally {
                await context.close();
            }
        }
    });

    test('actions fill their row on a phone', async ({ browser }) => {
        const { adminContext, adminPage } = await createRoom(browser, 'Admin', undefined, {
            skipSetup: true,
            viewport: { height: 640, width: 320 },
        });

        try {
            // Panel actions own their row below `sm`, so each one fills it
            // instead of floating label-sized in the middle of the card.
            for (const name of [/^Add Story$/i, /^Add Several$/i, /^Start Estimating$/i]) {
                const button = adminPage.getByRole('button', { name });
                const metrics = await button.evaluate((element) => ({
                    clientWidth: element.clientWidth,
                    rowWidth: Math.round(element.parentElement?.getBoundingClientRect().width ?? 0),
                    scrollWidth: element.scrollWidth,
                    width: Math.round(element.getBoundingClientRect().width),
                }));

                expect(metrics.width).toBe(metrics.rowWidth);
                expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
            }

            // A dialog footer stacks: the secondary and the primary action each
            // fill it, one above the other, instead of sharing one row.
            await adminPage
                .getByRole('button', { name: /Room Settings/i })
                .first()
                .click();
            const dialog = adminPage.getByRole('dialog', { name: /Room & Session Settings/i });
            await expect(dialog).toBeVisible();

            const cancel = await dialog.getByRole('button', { name: /^Cancel$/ }).boundingBox();
            const apply = await dialog
                .getByRole('button', { name: /Apply Settings/i })
                .boundingBox();
            expect(cancel).not.toBeNull();
            expect(apply).not.toBeNull();
            if (cancel && apply) {
                expect(apply.width).toBeGreaterThanOrEqual(cancel.width - 1);
                expect(Math.round(apply.x)).toBe(Math.round(cancel.x));
                expect(apply.y).toBeGreaterThan(cancel.y + cancel.height - 1);
            }
        } finally {
            await adminContext.close();
        }
    });

    test('long content stays inside a 320 px viewport', async ({ browser }) => {
        test.setTimeout(90_000);

        for (const locale of ['en-US', 'pt-BR']) {
            const { adminContext, adminPage } = await createRoom(
                browser,
                'x'.repeat(50),
                'Sprint planning '.repeat(8).slice(0, 120),
                { locale, viewport: { height: 640, width: 320 } }
            );

            try {
                const bulkButton = adminPage.getByRole('button', {
                    name: /Bulk import stories|Importar histórias em massa/i,
                });
                await bulkButton.click();

                const bulkInput = adminPage.getByLabel(
                    /User Stories \(One per line\)|Histórias de Usuário \(uma por linha\)/i
                );
                await bulkInput.fill(`${'T'.repeat(120)}; ${'D'.repeat(2000)}`);

                const importSubmit = adminPage.getByRole('button', {
                    name: /^(Import Stories|Importar Histórias)$/i,
                });
                await importSubmit.click();
                // The import dialog closes before the server answers, so the
                // dialog is not a completion signal: assert the row itself, the
                // 120-character title and the 2000-character description that
                // have to survive a 320 px viewport.
                const importedRow = adminPage
                    .getByRole('listitem')
                    .filter({ hasText: 'T'.repeat(120) });
                await expect(importedRow).toBeVisible();
                await expect(importedRow).toContainText('D'.repeat(2000));
                await expect(
                    adminPage.getByText(/Story Backlog \(2\)|Backlog de Histórias \(2\)/)
                ).toBeVisible();

                await expect
                    .poll(async () =>
                        adminPage.evaluate(
                            () =>
                                document.documentElement.scrollWidth <=
                                document.documentElement.clientWidth
                        )
                    )
                    .toBe(true);

                const roomBadge = adminPage.getByText(/^(Room|Sala): /i).first();
                await expect(roomBadge).toBeVisible();

                const participantsHeading = adminPage
                    .getByRole('heading', { name: /Participants|Participantes/i })
                    .or(adminPage.getByText(/^(Participants|Participantes)/i))
                    .first();
                await expect(participantsHeading).toBeVisible();

                const estimationHeading = adminPage
                    .getByRole('heading', { name: /Estimation|Estimativa/i })
                    .or(adminPage.getByText(/^(Estimation|Estimativa)$/i))
                    .first();
                await expect(estimationHeading).toBeVisible();

                const settingsButton = adminPage.getByRole('button', {
                    name: /Room Settings|Configurações da Sala/i,
                });
                await settingsButton.click();

                const settingsDialog = adminPage.getByRole('dialog');
                await expect(settingsDialog).toBeVisible();

                const box = await settingsDialog.boundingBox();
                expect(box).not.toBeNull();
                if (box) {
                    expect(box.width).toBeLessThanOrEqual(320);
                }

                await adminPage.keyboard.press('Escape');
                await expect(settingsDialog).toBeHidden();

                await test.info().attach(`content-stress-${locale}`, {
                    body: await adminPage.screenshot({ fullPage: true }),
                    contentType: 'image/png',
                });
            } finally {
                await adminContext.close();
            }
        }
    });
});
