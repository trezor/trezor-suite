import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { tradeEndpoint } from '../../fixtures/trading';
import {
    buildBuyDetailTrade,
    buyDetailStates,
    buyStatusTransition,
    getBuyDetailOrderId,
} from '../../fixtures/trading/buy/buy-detail';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');
const PREFERRED_PROVIDER = 'banxa';

test.describe('Trading - Buy detail', { tag: ['@webOnly', '@T3W1'] }, () => {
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
            await page.route(tradeEndpoint.buyWatch, async route => {
                const body = route.request().postDataJSON() as { status?: string } | null;
                await route.fulfill({ json: { status: body?.status } });
            });

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({ enableNetworks: [btcSymbol] });
            await walletPage.openTrading({ symbol: btcSymbol });
            await tradingPage.buyButton.click();
        },
    );

    test(
        'Buy detail shows every trade status',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, tradingResponses, tradingStore }) => {
            const provider = await tradingResponses.buy.preferredProvider(PREFERRED_PROVIDER);
            const providerName = provider.brandName ?? provider.companyName;

            await test.step('Seed a buy for every status and open the history', async () => {
                await tradingStore.insertTrades(
                    buyDetailStates.map(state =>
                        buildBuyDetailTrade({ state, exchange: provider.name }),
                    ),
                );
                await tradingPage.transactions.open();
            });

            for (const state of buyDetailStates) {
                await test.step(`Verify ${state.status} detail`, async () => {
                    await tradingPage.transactions
                        .transactionRow(getBuyDetailOrderId(state.status))
                        .root.click();
                    await tradingPage.verifyTransactionDetailState({
                        state,
                        providerName,
                        tradeTypeLabel: 'buy',
                    });
                    await tradingPage.backButton.click();
                    await expect(tradingPage.transactions.heading).toBeVisible();
                });
            }
        },
    );

    test(
        'Buy detail follows the trade status while it stays open',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, tradingPage, tradingResponses, tradingStore, tradingMock }) => {
            const provider = await tradingResponses.buy.preferredProvider(PREFERRED_PROVIDER);
            const providerName = provider.brandName ?? provider.companyName;
            const [initialState, ...nextStates] = buyStatusTransition;
            const orderId = getBuyDetailOrderId(initialState.status);

            await test.step(`Open the detail of a ${initialState.status} buy`, async () => {
                tradingMock.setTradeFlow('buy');
                await tradingMock.setStatus(initialState.status);
                await tradingStore.insertTrades([
                    buildBuyDetailTrade({ state: initialState, exchange: provider.name }),
                ]);
                await tradingPage.transactions.open();
                await page.clock.install();
                await tradingPage.transactions.transactionRow(orderId).root.click();
                await tradingPage.verifyTransactionDetailState({
                    state: initialState,
                    providerName,
                    tradeTypeLabel: 'buy',
                });
            });

            for (const state of nextStates) {
                await test.step(`Wait for status change to ${state.status}`, async () => {
                    await tradingMock.advanceStatus(state.status);
                    await tradingPage.verifyTransactionDetailState({
                        state,
                        providerName,
                        tradeTypeLabel: 'buy',
                    });
                });
            }
        },
    );
});
