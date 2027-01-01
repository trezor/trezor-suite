import type { Page } from '@playwright/test';
import type { BuyTrade, BuyTradeQuoteRequest, SellFiatTrade } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { TestStream } from '@trezor/e2e-utils';

import dump from '../../fixtures/remembered-wallet-db-lite.json';
import { tradeEndpoint } from '../../fixtures/trading';
import { expect, test } from '../../support/fixtures';
import type { IndexedDbDump } from '../../support/indexedDb';
import type { TradingPage } from '../../support/pageObjects/trading/tradingPage';
import { createTestAnnotation } from '../../support/reporters/annotations';
import type { PaymentMethods } from '../../support/types';

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');
const fundedEthAccountIndex = 2;

const buyFiatAmount = '1000';
const sellCryptoAmount = '0.006';
const swapCryptoAmount = '0.004';

const xrpAsset = { searchFilter: 'XRP', assetCryptoId: getCryptoId(asNetworkSymbol('xrp')) };
const usdcOnEthAsset = {
    searchFilter: 'USDC',
    networkFilter: ethSymbol,
    assetCryptoId: getCryptoId(ethSymbol, '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'),
};
const externalXrpAddress = 'rNaqKtKrMSwpwZSzRckPf7S96DkimjkF4H';
const xrpDestinationTag = '123456';

const selectEachPaymentMethod = async (
    tradingPage: TradingPage,
    quotes: (BuyTrade | SellFiatTrade)[],
) => {
    const paymentMethods = [
        ...new Set(
            quotes
                .filter(quote => !quote.error && quote.paymentMethod)
                .map(quote => quote.paymentMethod as PaymentMethods),
        ),
    ];
    expect(paymentMethods, 'Live API returned no offer with a payment method').not.toHaveLength(0);

    for (const paymentMethod of paymentMethods.slice(0, 2)) {
        await test.step(`Select ${paymentMethod}`, async () => {
            await tradingPage.inputs.selectPaymentMethod(paymentMethod);
            await tradingPage.quotes.waitForSync();
        });
    }
};

const selectUsStates = async (page: Page, tradingPage: TradingPage, quotesEndpoint: string) => {
    const { inputs } = tradingPage;

    await test.step('USA without a state blocks offers', async () => {
        await inputs.selectCountryOfResidence('US');
        await expect(inputs.subdivisionRequiredWarning).toHaveTranslation(
            'TR_TRADING_SUBDIVISION_REQUIRED_FOR_OFFERS',
        );
        await expect(tradingPage.quotes.selectedProvider).toBeHidden();
    });

    for (const subdivision of ['CA', 'NY']) {
        await test.step(`Selecting state ${subdivision} requests its quotes`, async () => {
            const quotesRequest = page.waitForRequest(quotesEndpoint);
            await inputs.selectCountrySubdivision(subdivision);

            expect((await quotesRequest).postDataJSON()).toMatchObject({
                country: 'US',
                subdivision,
            });
            await expect(inputs.subdivisionRequiredWarning).toBeHidden();
        });
    }
};

test.describe('Trading - Form pickers', { tag: ['@webOnly', '@noDevice', '@optional'] }, () => {
    test.use({
        startEmulator: false,
        setupEmulator: false,
    });

    test.beforeEach(async ({ page, indexedDb, walletPage }) => {
        await test.step('Wait for Suite to initialize IndexedDB schema', async () => {
            await indexedDb.waitForInit();
        });

        await test.step('Seed remembered wallet from real DB dump', async () => {
            await indexedDb.seedFromDump(dump as IndexedDbDump);
        });

        await test.step('Reload Suite with remembered state', async () => {
            await expect(page.getByTestId('@suite/loading')).toBeHidden({ timeout: 20_000 });
            await expect(page.getByTestId('@suite/bundle-loader')).toBeHidden({
                timeout: 20_000,
            });
            await expect(walletPage.deviceDisconnectedStatus).toBeVisible({ timeout: 20_000 });
        });
    });

    test(
        'User can click through the Buy form pickers',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, walletPage, tradingPage }) => {
            const { inputs, receiveAccount } = tradingPage;

            const quotes: BuyTrade[] =
                await test.step('Request quotes to buy Bitcoin', async () => {
                    await walletPage.openTradingGlobalButton.click();
                    await tradingPage.assetPicker.selectBuyAsset({
                        searchFilter: 'Bitcoin',
                        assetCryptoId: getCryptoId(btcSymbol),
                    });
                    const quotesResponse = page.waitForResponse(tradeEndpoint.buyQuotes);
                    await tradingPage.fillBuyForm({ amount: buyFiatAmount });

                    return (await quotesResponse).json();
                });

            await test.step('Payment method picks the offer for that method', async () => {
                await selectEachPaymentMethod(tradingPage, quotes);
            });

            await test.step('Bitcoin receive address of another account', async () => {
                await receiveAccount.selectSuiteReceiveAccount({ symbol: btcSymbol, atIndex: 1 });
            });

            await test.step('Adding a receive account asks to connect the device', async () => {
                await receiveAccount.verifyAddAccountAsksToConnectDevice();
            });

            await selectUsStates(page, tradingPage, tradeEndpoint.buyQuotes);

            await test.step('State picker lists and filters the states', async () => {
                await inputs.countrySubdivisionSelect.click();
                await expect(inputs.countrySubdivisionOption('CA')).toBeVisible();
                await inputs.countrySubdivisionSearch.fill('New');
                await expect(inputs.countrySubdivisionOption('NY')).toBeVisible();
                await expect(inputs.countrySubdivisionOption('CA')).toBeHidden();
                await page.modalCloseButton.click();
            });

            await test.step('Country without states hides the state picker', async () => {
                const quotesRequest = page.waitForRequest(tradeEndpoint.buyQuotes);
                await inputs.selectCountryOfResidence('CZ');

                const request: BuyTradeQuoteRequest = (await quotesRequest).postDataJSON();
                expect(request.country).toBe('CZ');
                expect(request.subdivision).toBeUndefined();
                await expect(inputs.countrySubdivisionSelect).toBeHidden();
                await tradingPage.quotes.waitForSync();
            });

            await test.step('External XRP address with a destination tag', async () => {
                await tradingPage.assetPicker.selectBuyAsset(xrpAsset);
                await expect(inputs.cryptoAmount).toHaveValue(/[1-9]/);
                await receiveAccount.selectNonSuiteReceiveAccount(
                    externalXrpAddress,
                    xrpDestinationTag,
                );
                await expect(receiveAccount.receiveAddressModal).toBeHidden();
                await tradingPage.quotes.waitForSync();
            });
        },
    );

    test(
        'User can click through the Sell form pickers',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, walletPage, tradingPage }) => {
            const quotes: SellFiatTrade[] =
                await test.step('Request quotes to sell Ethereum', async () => {
                    await walletPage.openTrading({
                        symbol: ethSymbol,
                        atIndex: fundedEthAccountIndex,
                    });
                    await tradingPage.sellTabButton.click();
                    const quotesResponse = page.waitForResponse(tradeEndpoint.sellQuotes);
                    await tradingPage.fillSellForm({
                        cryptoAmount: sellCryptoAmount,
                        networkSymbolOrTokenId: ethSymbol,
                    });

                    return (await quotesResponse).json();
                });

            await test.step('Payout method picks the offer for that method', async () => {
                await selectEachPaymentMethod(tradingPage, quotes);
            });

            await selectUsStates(page, tradingPage, tradeEndpoint.sellQuotes);
        },
    );

    test(
        'User can click through the Swap form pickers',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, walletPage, tradingPage }) => {
            const { inputs, receiveAccount, quotes } = tradingPage;

            await test.step('Request quotes to swap ETH to USDC', async () => {
                await walletPage.openAccount({
                    symbol: ethSymbol,
                    atIndex: fundedEthAccountIndex,
                });
                await walletPage.swapButton.click();
                await tradingPage.verifySwapFormOpened(/ETH/);
                await tradingPage.assetPicker.selectBuyAsset(usdcOnEthAsset);
                await inputs.cryptoAmount.fill(swapCryptoAmount);
                await quotes.waitForSync();
            });

            await test.step('Switching From and To swaps the assets and back', async () => {
                await inputs.switchAssetsButton.click();
                await expect(inputs.youPayAssetSymbol).toHaveText('USDC', { ignoreCase: true });
                await expect(inputs.youGetAssetSymbol).toHaveText('ETH', { ignoreCase: true });

                await inputs.switchAssetsButton.click();
                await expect(inputs.youPayAssetSymbol).toHaveText('ETH', { ignoreCase: true });
                await expect(inputs.youGetAssetSymbol).toHaveText('USDC', { ignoreCase: true });
            });

            await test.step('Offers modal filters', async () => {
                await quotes.selectedProvider.click();
                await expect(quotes.offersModal).toBeVisible();
                for (const filter of ['dex', 'cex', 'all'] as const) {
                    await quotes.selectOffersFilter(filter);
                }
                await page.modalCloseButton.click();
                await expect(quotes.offersModal).toBeHidden();
            });

            await test.step('Adding a receive account asks to connect the device', async () => {
                await receiveAccount.verifyAddAccountAsksToConnectDevice();
            });

            await test.step('Switching to an inactive network explains why', async () => {
                await tradingPage.assetPicker.selectBuyAsset(xrpAsset);
                await expect(inputs.youGetAssetSymbol).toHaveText('XRP', { ignoreCase: true });
                await inputs.switchAssetsButton.click();
                await expect(inputs.switchAssetsModal).toBeVisible();
                await inputs.switchAssetsModalConfirm.click();
                await expect(inputs.switchAssetsModal).toBeHidden();
            });
        },
    );
});
