import type { ExchangeTradeQuoteRequest } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import dump from '../../fixtures/remembered-wallet-db-lite.json';
import { tradeEndpoint } from '../../fixtures/trading';
import { expect, test } from '../../support/fixtures';
import type { IndexedDbDump } from '../../support/indexedDb';
import type { TradingPage } from '../../support/pageObjects/trading/tradingPage';
import { createTestAnnotation } from '../../support/reporters/annotations';

const fundedSymbol = asNetworkSymbol('eth');
const fundedAccountIndex = 2;
const insufficientCryptoAmount = '1000';

const sellBalance = '18.071803';
const sellDecimals = 6;
const amount = '12.12345';
const baseCurrencyAmount = '10';

// Each "To" asset and the Suite receive network expected for it.
const buyAssets: {
    label: string;
    buy: Parameters<TradingPage['assetPicker']['selectBuyAsset']>[0];
    receiveNetwork: NetworkSymbol;
    accountIndex: number;
}[] = [
    {
        label: 'ETH@ETH',
        buy: {
            // Request the default to verify the picker skips the already-selected option,
            // which the dropdown omits from its menu.
            networkFilter: 'all-networks',
            searchFilter: 'Ethereum',
            assetCryptoId: getCryptoId(fundedSymbol),
        },
        receiveNetwork: fundedSymbol,
        accountIndex: fundedAccountIndex,
    },
    {
        label: 'USDC@SOL',
        buy: {
            searchFilter: 'USDC',
            networkFilter: 'sol',
            assetCryptoId: getCryptoId(
                asNetworkSymbol('sol'),
                'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
            ),
        },
        receiveNetwork: asNetworkSymbol('sol'),
        accountIndex: 3,
    },
    {
        label: 'USDT@ETH',
        buy: {
            searchFilter: 'USDT',
            networkFilter: 'eth',
            assetCryptoId: getCryptoId(fundedSymbol, '0xdac17f958d2ee523a2206206994597c13d831ec7'),
        },
        receiveNetwork: fundedSymbol,
        accountIndex: fundedAccountIndex,
    },
    {
        label: 'ETH@ETH',
        buy: {
            searchFilter: 'ETH',
            networkFilter: 'eth',
            assetCryptoId: getCryptoId(fundedSymbol),
        },
        receiveNetwork: fundedSymbol,
        accountIndex: fundedAccountIndex,
    },
];

test.describe('Trading - Swap inputs', { tag: ['@webOnly', '@noDevice', '@optional'] }, () => {
    test.use({
        startEmulator: false,
        setupEmulator: false,
    });

    test.describe.configure({ timeout: 3 * 60 * 1000 });

    test.beforeEach(async ({ page, indexedDb, walletPage }) => {
        await test.step('Wait for Suite to initialize IndexedDB schema', async () => {
            await indexedDb.waitForInit();
        });

        await test.step('Seed remembered wallet from real DB dump', async () => {
            await indexedDb.seedFromDump(dump as IndexedDbDump);
        });

        await test.step('Reload Suite with remembered state', async () => {
            await expect(page.getByTestId('@suite/loading')).toBeHidden({
                timeout: 20_000,
            });
            await expect(page.getByTestId('@suite/bundle-loader')).toBeHidden({
                timeout: 20_000,
            });
            await expect(walletPage.deviceDisconnectedStatus).toBeVisible({
                timeout: 20_000,
            });
        });
    });

    test(
        'Swap form inputs validation',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, walletPage, tradingPage }) => {
            await test.step('Open the funded account and open the Swap form', async () => {
                await walletPage.openAccount({ symbol: fundedSymbol, atIndex: fundedAccountIndex });
                await walletPage.swapButton.click();
                await tradingPage.verifySwapFormOpened(/ETH/);
            });

            await test.step('Select sell asset USDC@ETH)', async () => {
                const { assetPicker } = tradingPage;
                const fundedAccount = {
                    accountSymbol: fundedSymbol,
                    accountType: 'normal',
                    index: fundedAccountIndex,
                };
                const ethOption = assetPicker.sellOption(fundedAccount);
                const usdcOption = assetPicker.sellOption({
                    ...fundedAccount,
                    tokenSymbol: 'USDC',
                });

                await assetPicker.openSellModal.click();
                await expect(ethOption).toBeVisible();
                await assetPicker.searchAsset('USDC');
                await expect(usdcOption).toBeVisible();
                await expect(ethOption).toBeHidden();
                await usdcOption.click();
            });

            for (const [index, asset] of buyAssets.entries()) {
                await test.step(`[${asset.label}] Select buy asset and fill amount`, async () => {
                    const quotesResponse = page.waitForResponse(tradeEndpoint.swapQuotes);
                    await tradingPage.assetPicker.selectBuyAsset(asset.buy);
                    await tradingPage.inputs.cryptoAmount.fill(amount);
                    await quotesResponse;
                    await tradingPage.quotes.waitForSync();
                });

                // The form is now fully filled, so the read-only assertions about its
                // resulting state (ticker, amount, offer, provider) all run together.
                await test.step(`[${asset.label}] Verify filled form state`, async () => {
                    await expect(tradingPage.inputs.youPayAssetSymbol).toHaveText('USDC', {
                        ignoreCase: true,
                    });
                    await expect(tradingPage.inputs.cryptoAmount).toHaveValue(amount);
                    await expect(
                        tradingPage.inputs.youPayError,
                        `[${asset.label}] amount ${amount} is outside the live swap limits; adjust the test amount.`,
                    ).toBeHidden();

                    await expect(tradingPage.inputs.receiveAmount).toHaveText(/[1-9]/, {
                        timeout: 15_000,
                    });
                    await expect(tradingPage.quotes.selectedProvider).toBeVisible();
                    await expect(tradingPage.quotes.selectedProviderName).not.toBeEmpty();

                    await page.expectReduxObjectNotToBeEmpty(
                        'wallet.trading.composedTransactionInfo',
                    );
                });

                await test.step(`[${asset.label}] Change provider`, async () => {
                    await tradingPage.quotes.chooseDifferentOfferIfAvailable();
                });

                await test.step(`[${asset.label}] Select receive account`, async () => {
                    await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                        symbol: asset.receiveNetwork,
                        atIndex: asset.accountIndex,
                    });
                });

                // We want to run the "the fraction / Max / amount limits" asserts only once in this loop.
                // No value in testing it multiple times with different "Swap to Asset network"
                if (index > 0) {
                    continue;
                }

                await test.step('Base currency amount converts to the crypto the swap sends', async () => {
                    const quotesRequest = page.waitForRequest(tradeEndpoint.swapQuotes);
                    await tradingPage.inputs.baseCurrencyAmount.fill(baseCurrencyAmount);

                    const request: ExchangeTradeQuoteRequest = (await quotesRequest).postDataJSON();
                    await expect(tradingPage.inputs.cryptoAmount).toHaveValue(/[1-9]/);
                    const sendAmount = await tradingPage.inputs.cryptoAmount.inputValue();
                    expect(request.sendStringAmount).toBe(sendAmount.replace(/,/g, ''));
                    await expect(tradingPage.inputs.baseCurrencyAmount).toHaveValue(
                        baseCurrencyAmount,
                    );
                });

                await test.step('Verify fraction buttons', async () => {
                    await tradingPage.inputs.verifyFractionButtons(sellBalance, sellDecimals);
                });

                await test.step('Verify Max amount (full token balance)', async () => {
                    await tradingPage.inputs.fractionButtons
                        .getByRole('button', { name: 'Max' })
                        .click();
                    await expect(tradingPage.inputs.cryptoAmount).toHaveValue(sellBalance);
                });

                await test.step('Verify amount limits', async () => {
                    await tradingPage.inputs.cryptoAmount.fill(insufficientCryptoAmount);
                    await expect(tradingPage.inputs.youPayError).toHaveTranslation(
                        'AMOUNT_IS_NOT_ENOUGH',
                        { timeout: 15_000 },
                    );
                    // The offer quoted for the previous amount must not stay under "You get".
                    await expect(tradingPage.inputs.receiveAmount).toHaveText('0.0');

                    await tradingPage.inputs.cryptoAmount.clear();
                    await expect(tradingPage.inputs.youPayError).toBeHidden();
                });
            }
        },
    );
});
