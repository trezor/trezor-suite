import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

/**
 * `mnemonic_all` is funded across many coins, so enabling btc + eth + ltc updates many account
 * entities at once — far more account churn than the single-account `wallet-discovery` scenario,
 * while needing no passphrase and no THP so it still runs on Safe 5.
 *
 * Unlike the other scenarios, which ride along inside tests that exist anyway, this one is a test of
 * its own and therefore costs the desktop suite one extra run per device model it is tagged for. No
 * existing test discovers several funded networks at once, and measuring a flow the suite does not
 * already perform is what that run buys.
 */
test.describe('Performance', { tag: ['@T3W1', '@T3T1', '@perf'] }, () => {
    test.use({
        deviceSetup: { mnemonic: 'mnemonic_all' },
        electronConf: { measurePerf: true },
    });

    test.beforeEach(async ({ onboardingPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({
            enableNetworks: [
                asNetworkSymbol('btc'),
                asNetworkSymbol('eth'),
                asNetworkSymbol('ltc'),
            ],
        });
    });

    test(
        'multi-account discovery stays within its performance limits',
        { annotation: createTestAnnotation({ stream: TestStream.Network }) },
        async ({ dashboardPage, walletPage, perf }) => {
            await dashboardPage.openDeviceSwitcher();
            await dashboardPage.ejectWallet();

            await perf.measure('multi-account-discovery', async () => {
                await dashboardPage.addStandardWallet();
            });

            await expect(
                walletPage.balanceOfAccount({ symbol: asNetworkSymbol('btc'), atIndex: 0 }),
            ).toBeVisible();
        },
    );
});
