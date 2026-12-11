import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { tradeEndpoint } from '../../fixtures/trading';
import {
    buildSellDetailTrade,
    getSellDetailOrderId,
    sellDetailStates,
    sellResumableStatuses,
} from '../../fixtures/trading/sell/sell-detail';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');
const sellConfirmUrl = /\/accounts\/coinmarket\/sell\/confirm/;

test.describe('Trading - Sell detail', { tag: ['@webOnly', '@T3W1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_academic' } });

    test.beforeEach(
        async ({
            page,
            onboardingPage,
            settingsPage,
            walletPage,
            tradingPage,
            tradingResponses: _tradingResponses,
        }) => {
            await page.route(tradeEndpoint.sellWatch, async route => {
                const body = route.request().postDataJSON() as { status?: string } | null;
                await route.fulfill({ json: { status: body?.status } });
            });

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({ enableNetworks: [btcSymbol] });
            await walletPage.openTrading({ symbol: btcSymbol });
            await tradingPage.sellTabButton.click();
        },
    );

    test(
        'Sell detail shows every trade status',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, tradingPage, tradingResponses, tradingStore }) => {
            const provider = await tradingResponses.sell.preferredProvider('banxa-sell');

            await test.step('Seed a sell for every status and open the history', async () => {
                await tradingStore.insertTrades([
                    ...sellDetailStates.map(state =>
                        buildSellDetailTrade({ trade: state, exchange: provider.name }),
                    ),
                    ...sellResumableStatuses.map(status =>
                        buildSellDetailTrade({ trade: { status }, exchange: provider.name }),
                    ),
                ]);
                await tradingPage.transactions.open();
            });

            for (const state of sellDetailStates) {
                await test.step(`Verify ${state.status} detail`, async () => {
                    await tradingPage.transactions
                        .transactionRow(getSellDetailOrderId(state.status))
                        .root.click();
                    await tradingPage.verifyTransactionDetailState({
                        state,
                        providerName: provider.companyName,
                        tradeTypeLabel: 'sell',
                    });
                    await tradingPage.backButton.click();
                    await expect(tradingPage.transactions.heading).toBeVisible();
                });
            }

            for (const status of sellResumableStatuses) {
                await test.step(`Verify ${status} resumes the sell instead of the detail`, async () => {
                    await tradingPage.transactions
                        .transactionRow(getSellDetailOrderId(status))
                        .root.click();
                    await expect(page).toHaveURL(sellConfirmUrl);
                    await page.goBack();
                    await expect(tradingPage.transactions.heading).toBeVisible();
                });
            }
        },
    );
});
