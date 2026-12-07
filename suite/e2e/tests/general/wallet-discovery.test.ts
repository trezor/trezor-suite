import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');

test.use({
    deviceSetup: { mnemonic: 'mnemonic_all' },
    electronConf: { measurePerf: true },
});

test.beforeEach(async ({ onboardingPage, settingsPage }) => {
    await onboardingPage.completeOnboarding();
    await settingsPage.changeNetworks({ enableNetworks: [btcSymbol] });
});

test.describe('Wallet discover tests', { tag: ['@T3W1', '@T3T1', '@perf'] }, () => {
    test(
        'Discover a standard wallet',
        {
            annotation: createTestAnnotation({
                testCase: 'Verify that a user can successfully discover a standard wallet.',
                category: TestCategory.Wallets,
                priority: TestPriority.Critical,
                stream: TestStream.Network,
            }),
        },
        async ({ dashboardPage, walletPage, perf }) => {
            await dashboardPage.openDeviceSwitcher();
            await dashboardPage.ejectWallet();

            await perf.measure('wallet-discovery', async () => {
                await dashboardPage.addStandardWallet();
            });

            await expect(
                walletPage.balanceOfAccount({ symbol: btcSymbol, atIndex: 0 }),
            ).toBeVisible();

            // A natural spot for rerender loops: selected-account change plus account view re-render.
            await perf.measure('account-switch', async () => {
                await walletPage.openAccount({ symbol: btcSymbol });
            });
        },
    );
});
