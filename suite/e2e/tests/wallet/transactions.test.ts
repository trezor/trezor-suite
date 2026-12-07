import { messages } from '@suite/intl';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { graphRangeOptions } from '../../support/pageObjects/dashboardPage';
import { createTestAnnotation } from '../../support/reporters/annotations';

const rangeData: { range: graphRangeOptions; label: string }[] = [
    { range: 'day', label: messages['TR_DATE_DAY_LONG'].defaultMessage },
    { range: 'week', label: messages['TR_DATE_WEEK_LONG'].defaultMessage },
    { range: 'month', label: messages['TR_DATE_MONTH_LONG'].defaultMessage },
    { range: 'year', label: messages['TR_DATE_YEAR_LONG'].defaultMessage },
    { range: 'all', label: messages['TR_ALL'].defaultMessage },
];

test.describe('Account transactions overview', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_all' } });

    test.beforeEach(async ({ onboardingPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
    });

    test(
        'Check graph span and search a transaction by BTC address',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ walletPage, dashboardPage }) => {
            await test.step('Cycle thru all time range filters', async () => {
                await walletPage.openAccount({ symbol: asNetworkSymbol('btc') });
                // The graph is lazy-loaded and pushes the range selector down once it mounts.
                await expect(dashboardPage.transactionsGraphChart).toBeVisible();
                for (const { range, label } of rangeData) {
                    await dashboardPage.graphRangeSelector(range).click();
                    const labelElement = walletPage.transactionSummaryTitle.getByText(label);
                    await expect(labelElement).toBeVisible();
                }
            });

            const latestTransactionAddress =
                await test.step('Find the latest transaction', async () => {
                    const address = walletPage.transactionAddress.first();
                    await expect(address).not.toBeEmpty();

                    return (await address.innerText()).replace(/\s/g, '').slice(-4);
                });

            await test.step('Search for latest transaction by its address', async () => {
                await walletPage.transactionSearch.fill(latestTransactionAddress);
                await expect(walletPage.transactionItem.first()).toBeVisible();
            });
        },
    );
});
