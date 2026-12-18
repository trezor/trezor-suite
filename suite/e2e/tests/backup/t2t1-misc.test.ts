import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

test.describe('Backup misc', { tag: ['@T2T1', '@optional'] }, () => {
    test.use({
        deviceSetup: { needs_backup: true },
    });

    test.beforeEach(async ({ onboardingPage, settingsPage, dashboardPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
        await dashboardPage.navigateTo();
    });

    test(
        'Backup should reset if modal is closed',
        { annotation: createTestAnnotation({ stream: TestStream.Growth }) },
        async ({ onboardingPage, dashboardPage }) => {
            await dashboardPage.notificationNoBackupButton.click();
            await onboardingPage.backup.understandWhatSeedIsCheckbox.click();
            await onboardingPage.backup.hasEnoughTimeCheckbox.click();
            await onboardingPage.backup.isInPrivateCheckbox.click();
            await expect(
                onboardingPage.backup.understandWhatSeedIsCheckbox.locator('input'),
            ).toBeChecked();
            await expect(
                onboardingPage.backup.hasEnoughTimeCheckbox.locator('input'),
            ).toBeChecked();
            await expect(onboardingPage.backup.isInPrivateCheckbox.locator('input')).toBeChecked();
            await onboardingPage.backup.closeButton.click();
            await dashboardPage.notificationNoBackupButton.click();

            //at this moment, after modal was closed and opened again, no checkbox should be checked
            await expect(
                onboardingPage.backup.understandWhatSeedIsCheckbox.locator('input'),
            ).not.toBeChecked();
            await expect(
                onboardingPage.backup.hasEnoughTimeCheckbox.locator('input'),
            ).not.toBeChecked();
            await expect(
                onboardingPage.backup.isInPrivateCheckbox.locator('input'),
            ).not.toBeChecked();
        },
    );

    test(
        'User disconnected device that is remembered. Should not be allowed to initiate backup',
        { annotation: createTestAnnotation({ stream: TestStream.Growth }) },
        async ({ page, device, dashboardPage, onboardingPage }) => {
            await expect(dashboardPage.graph).toBeVisible();
            await dashboardPage.openDeviceSwitcher();
            await dashboardPage.walletAtIndex(0).click();
            await dashboardPage.notificationNoBackupButton.click();
            await onboardingPage.backup.understandWhatSeedIsCheckbox.click();
            await onboardingPage.backup.hasEnoughTimeCheckbox.click();
            await onboardingPage.backup.isInPrivateCheckbox.click();

            await device.powerOff();
            await expect(page.getByTestId('@backup/no-device')).toBeVisible();
        },
    );
});
