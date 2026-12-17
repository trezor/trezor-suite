import { AddressFormatter } from '@suite-common/formatters';
import { getNetwork } from '@suite-common/wallet-config';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { tradeEndpoint } from '../../fixtures/trading';
import {
    CEX_SWAP_RECEIVE_AMOUNT,
    CEX_SWAP_SEND_AMOUNT,
    buildSwapDetailTrade,
    cexSwapDetailStates,
    dexSwapDetailStates,
    getSwapDetailOrderId,
} from '../../fixtures/trading/swap/swap-detail';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');
const ltcSymbol = asNetworkSymbol('ltc');

test.describe('Trading - Swap detail', { tag: ['@webOnly', '@T3W1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_academic' } });

    test.beforeEach(
        async ({
            page,
            onboardingPage,
            settingsPage,
            walletPage,
            tradingResponses: _tradingResponses,
        }) => {
            await page.route(tradeEndpoint.swapWatch, async route => {
                const body = route.request().postDataJSON() as { status?: string } | null;
                await route.fulfill({ json: { status: body?.status } });
            });

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [btcSymbol, asNetworkSymbol('eth'), ltcSymbol],
            });
            await walletPage.openSwapTrading({ symbol: btcSymbol });
        },
    );

    test(
        'Swap detail shows every CEX and DEX trade status',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, tradingResponses, tradingStore }) => {
            const cexProvider = await tradingResponses.swap.preferredProvider(
                'changelly',
                provider => !provider.isDex,
            );
            const dexProvider = await tradingResponses.swap.preferredProvider(
                'lifi',
                provider => provider.isDex,
            );
            const detailChecks = [
                { states: cexSwapDetailStates, isDex: false, provider: cexProvider },
                { states: dexSwapDetailStates, isDex: true, provider: dexProvider },
            ].flatMap(({ states, isDex, provider }) =>
                states.map(state => ({ state, isDex, provider })),
            );

            await test.step('Seed a swap for every status and open the history', async () => {
                await tradingStore.insertTrades(
                    detailChecks.map(({ state, isDex, provider }) =>
                        buildSwapDetailTrade({ state, exchange: provider.name, isDex }),
                    ),
                );
                await tradingPage.transactions.open();
            });

            for (const { state, isDex, provider } of detailChecks) {
                const orderId = getSwapDetailOrderId(state.status, isDex);

                await test.step(`Verify ${isDex ? 'DEX' : 'CEX'} ${state.status} detail`, async () => {
                    await tradingPage.transactions.transactionRow(orderId).root.click();
                    await tradingPage.verifyTransactionDetailState({
                        state,
                        providerName: provider.companyName,
                        tradeTypeLabel: 'swap',
                    });

                    await tradingPage.backButton.click();
                    await expect(tradingPage.transactions.heading).toBeVisible();
                });
            }

            await test.step('Verify the detail sidebar of a completed swap', async () => {
                const orderId = getSwapDetailOrderId('SUCCESS', false);
                const { transactionDetailSidebar } = tradingPage;

                await tradingPage.transactions.transactionRow(orderId).root.click();

                await expect
                    .soft(transactionDetailSidebar.sendAmount)
                    .toHaveText(`${localizeNumber(CEX_SWAP_SEND_AMOUNT)} BTC`);
                await expect
                    .soft(transactionDetailSidebar.receiveAmount)
                    .toHaveText(`${localizeNumber(CEX_SWAP_RECEIVE_AMOUNT)} LTC`);
                await expect
                    .soft(transactionDetailSidebar.provider)
                    .toHaveText(cexProvider.companyName);
                await expect
                    .soft(transactionDetailSidebar.orderId)
                    .toHaveText(
                        AddressFormatter.format(orderId, { format: 'long', isChunked: false }),
                    );
                await expect
                    .soft(transactionDetailSidebar.sendAccount)
                    .toContainText(getNetwork(btcSymbol).name);
                await expect
                    .soft(transactionDetailSidebar.receiveAccount)
                    .toContainText(getNetwork(ltcSymbol).name);
            });
        },
    );
});
