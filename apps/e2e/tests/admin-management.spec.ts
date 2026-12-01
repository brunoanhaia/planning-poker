import { test, expect } from '@playwright/test';

import { createRoom } from './support/room-session';

test.describe('Admin Management', () => {
    test('renames the room from the navbar with the keyboard', async ({ browser }) => {
        const { adminContext, adminPage } = await createRoom(browser, 'Admin', 'Original title', {
            skipSetup: true,
        });

        try {
            await adminPage.getByRole('button', { name: /^Rename room$/ }).click();
            const dialog = adminPage.getByRole('dialog', { name: /Rename Room/i });
            await expect(dialog).toBeVisible();

            // Enter must submit and close: closing restores focus to the trigger,
            // and the keystroke's default action must not activate it again.
            await adminPage.locator('#room-title-input').fill('Renamed title');
            await adminPage.locator('#room-title-input').press('Enter');

            await expect(dialog).toBeHidden();
            await expect(adminPage.getByText('Renamed title', { exact: true })).toBeVisible();
        } finally {
            await adminContext.close();
        }
    });

    test('admin can manage room settings', async ({ browser }) => {
        const adminContext = await browser.newContext();
        const adminPage = await adminContext.newPage();
        await adminPage.goto('/');

        await adminPage.getByLabel(/Your Display Name/i).fill('Admin');
        await adminPage.getByRole('button', { name: /^Enter Room$/i }).click();

        // Verify Settings is accessible
        // Both the navbar icon and the setup screen expose this name; either
        // opens the same modal.
        await adminPage
            .getByRole('button', { name: /Room Settings/i })
            .first()
            .click();

        // Check if the dialog is open
        const dialog = adminPage.getByRole('dialog');
        await expect(dialog).toBeVisible();

        // The theme renders the lock control as a MUI Switch, which exposes
        // role="switch" rather than "checkbox".
        const lockSwitch = adminPage.getByRole('switch', { name: /Lock Room/i });
        await lockSwitch.click();

        // Save settings
        await adminPage.getByRole('button', { name: /Apply Settings/i }).click();

        // Wait for modal to close
        await expect(dialog).toBeHidden();

        // Verify Locked chip is visible
        await expect(adminPage.getByText('Locked').first()).toBeVisible();

        await adminContext.close();
    });
});
