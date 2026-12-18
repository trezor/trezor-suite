import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

test.describe('Passphrase duplicate', { tag: ['@T3W1', '@T3T1', '@optional'] }, () => {
    test.use({ deviceSetup: { passphrase_protection: true } });

    test.beforeEach(async ({ onboardingPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
    });

    test(
        'attempt to add the same hidden wallet twice results in warning',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ dashboardPage }) => {
            const passphraseToType = 'taxation is theft';

            await test.step('Add first passphrase wallet', async () => {
                await dashboardPage.openDeviceSwitcher();
                await dashboardPage.addUnusedHiddenWallet(passphraseToType);
            });

            await test.step('Attempt to add another wallet with the same passphrase', async () => {
                await dashboardPage.openDeviceSwitcher();
                await dashboardPage.addHiddenWallet(passphraseToType, {
                    skipDiscovery: true,
                    entry: 'suite',
                });
                await expect(dashboardPage.passphraseDuplicateHeader).toBeVisible();
                await expect(dashboardPage.passphraseDuplicateHeader).toHaveTranslation(
                    'TR_WALLET_DUPLICATE_TITLE',
                );
                await expect(dashboardPage.passphraseDuplicateDesc).toHaveTranslation(
                    'TR_WALLET_DUPLICATE_DESC',
                );
            });
        },
    );
});
