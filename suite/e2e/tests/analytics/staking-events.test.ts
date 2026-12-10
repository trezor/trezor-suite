import { stakingNavigateEvent } from '@suite/analytics';
import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';

test.describe('Analytics Events - Staking Navigate', { tag: ['@T3W1', '@optional'] }, () => {
    test.beforeEach(
        async ({ onboardingPage, settingsPage, earnStakingApiMock: _earnStakingApiMock }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [asNetworkSymbol('eth'), asNetworkSymbol('ada')],
            });
        },
    );

    // --- Staking Navigation Events ---
    const coins: NetworkSymbol[] = [asNetworkSymbol('eth'), asNetworkSymbol('ada')];

    for (const coin of coins) {
        test(
            `Should log the event ${stakingNavigateEvent.name} - ${coin.toUpperCase()} from account menu`,
            {
                annotation: createTestAnnotation({
                    testCase: `Verify that the ${stakingNavigateEvent.name} event is logged for ${coin.toUpperCase()} when navigating from the account menu`,
                    category: TestCategory.General,
                    priority: TestPriority.Medium,
                    stream: TestStream.Growth,
                }),
            },
            async ({ analyticsHelper, walletPage }) => {
                await walletPage.openAccount({ symbol: coin });

                // Set up listeners
                const analyticsPromise = analyticsHelper.waitForEvent({
                    c_type: stakingNavigateEvent.name,
                    networkSymbol: coin,
                });

                // Perform the action
                await walletPage.stakingButton.click();

                // Await the listeners
                const payload = await analyticsPromise;

                expect(payload).toMatchObject({
                    c_type: stakingNavigateEvent.name,
                    networkSymbol: coin,
                });
            },
        );

        test(
            `Should log ${stakingNavigateEvent.name} - ${coin.toUpperCase()} from dashboard assets`,
            {
                annotation: createTestAnnotation({
                    testCase: `Verify that the ${stakingNavigateEvent.name} event is logged for ${coin.toUpperCase()} when navigating from the dashboard`,
                    category: TestCategory.General,
                    priority: TestPriority.Medium,
                    stream: TestStream.Growth,
                }),
            },
            async ({ analyticsHelper, dashboardPage }) => {
                await dashboardPage.navigateTo();

                // Set up listeners
                const analyticsPromise = analyticsHelper.waitForEvent({
                    c_type: stakingNavigateEvent.name,
                    networkSymbol: coin,
                });

                // Perform the actin
                await dashboardPage.stakeButton(coin).click();

                // Await the listeners
                const payload = await analyticsPromise;

                expect(payload).toMatchObject({
                    c_type: stakingNavigateEvent.name,
                    networkSymbol: coin,
                });
            },
        );
    }
});
