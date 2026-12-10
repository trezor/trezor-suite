import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const PIN = '1';

// T1B1 only: it can be locked by reconnecting it. A newer model asks for the PIN while it boots,
// before Suite can reach it, and is unlocked again once it can.
test.describe('Passphrase on a locked device', { tag: ['@T1B1'] }, () => {
    test.use({
        deviceSetup: { mnemonic: 'mnemonic_all', passphrase_protection: true, pin: PIN },
    });

    test.beforeEach(async ({ onboardingPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
    });

    test(
        'User can open a passphrase wallet after unlocking the device with the PIN',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ device, dashboardPage, walletPage, trezorInput }) => {
            await test.step('Lock the device by reconnecting it', async () => {
                await device.powerOff();
                await expect(walletPage.deviceDisconnectedStatus).toBeVisible({ timeout: 30_000 });
                await device.powerOn();
                await expect(walletPage.deviceDisconnectedStatus).toBeHidden({ timeout: 30_000 });
            });

            await test.step('Start opening a passphrase wallet', async () => {
                await dashboardPage.openDeviceSwitcher();
                await dashboardPage.addHiddenWalletButton.click();
                await dashboardPage.addExistingHiddenWalletButton.click();
            });

            await test.step('Unlock the device with the PIN', async () => {
                await trezorInput.enterPinOnBlindMatrix(PIN);
            });

            // The PIN prompt has to give way to the passphrase one, or the flow is stuck.
            await test.step('Suite asks for the passphrase', async () => {
                await expect(dashboardPage.passphraseInput).toBeVisible();
            });
        },
    );
});
