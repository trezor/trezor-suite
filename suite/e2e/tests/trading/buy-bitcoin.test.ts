import type { BuyTradeQuoteRequest } from 'invity-api';

import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { tradeEndpoint } from '../../fixtures/trading';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');

const fiatAmount = '1000';
const fiatCurrency = 'CZK';
const formattedFiatAmount = `${fiatCurrency} ${localizeNumber(fiatAmount, 'en-US', 2)}`;
const detailFiatAmount = localizeNumber(fiatAmount, 'en-US');
const receiveAccountLabel = 'Bitcoin #2';
const baseCurrencyAmount = '10';

// TEMPORARY(POC): runs the buy tests on both variants of the tradingBuyForm experiment. Drop the legacy run together with LegacyTradingBuyForm.
for (const buyForm of ['legacy', 'rebuilt'] as const) {
    test.describe(
        `Trading - Buy BTC${buyForm === 'rebuilt' ? ' (rebuilt form)' : ''}`,
        { tag: ['@T3W1', '@T3T1'] },
        () => {
            test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

            test.beforeEach(
                async ({
                    onboardingPage,
                    dashboardPage,
                    settingsPage,
                    walletPage,
                    tradingMock,
                    tradingPage,
                }) => {
                    tradingMock.setTradeFlow('buy');
                    await tradingMock.rewriteProviderRedirect();
                    await tradingMock.setStatus('SUBMITTED');

                    await onboardingPage.completeOnboarding();
                    await settingsPage.changeNetworks({ enableNetworks: [btcSymbol] });
                    await dashboardPage.deviceSwitchingOpenButton.click();
                    await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
                    if (buyForm === 'rebuilt') {
                        await tradingPage.enableRebuiltBuyForm();
                    }
                    await walletPage.openTrading({ symbol: btcSymbol, atIndex: 1 });
                },
            );

            test(
                'Buy Bitcoin from compared offer',
                { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
                async ({ tradingPage, tradingResponses }) => {
                    await test.step('Fill input amount and open the offer comparison modal', async () => {
                        await tradingPage.fillBuyForm({
                            amount: fiatAmount,
                            selectReceiveAddress: async () => {
                                await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                                    symbol: btcSymbol,
                                    atIndex: 1,
                                });
                            },
                        });
                    });

                    let comparedProviderName: string;

                    await test.step('Pick an offer other than the best one', async () => {
                        await tradingPage.quotes.chooseDifferentOfferIfAvailable();
                        comparedProviderName =
                            await tradingPage.quotes.selectedProviderName.innerText();
                    });

                    await test.step('Verify the trade is created with the picked provider', async () => {
                        await tradingPage.buyBestOfferButton.click();
                        await tradingPage.confirmation.buyButton.click();

                        const { exchange } = await tradingResponses.buy.trade();
                        expect(await tradingResponses.buy.companyName(exchange)).toBe(
                            comparedProviderName,
                        );
                    });
                },
            );

            test(
                'Buy Bitcoin from best offer',
                { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
                async ({ page, tradingPage, tradingMock, tradingResponses }) => {
                    await test.step('Base currency amount converts to the crypto the buy requests', async () => {
                        await tradingPage.waitForFormReset('buy');
                        const quotesRequest = page.waitForRequest(tradeEndpoint.buyQuotes);
                        await tradingPage.inputs.baseCurrencyAmount.fill(baseCurrencyAmount);

                        const request: BuyTradeQuoteRequest = (await quotesRequest).postDataJSON();
                        await expect(tradingPage.inputs.cryptoAmount).toHaveValue(/[1-9]/);
                        const cryptoAmount = await tradingPage.inputs.cryptoAmount.inputValue();
                        expect(request.wantCrypto).toBe(true);
                        expect(request.cryptoStringAmount).toBe(cryptoAmount.replace(/,/g, ''));
                        await expect(tradingPage.inputs.baseCurrencyAmount).toHaveValue(
                            baseCurrencyAmount,
                        );

                        await tradingPage.inputs.baseCurrencyAmount.clear();
                        await expect(tradingPage.inputs.cryptoAmount).toHaveValue('');
                        await expect(tradingPage.inputs.fiatAmount).toHaveValue('');
                    });

                    const quotesRequest = page.waitForRequest(tradeEndpoint.buyQuotes);

                    await test.step('Fill in a buy request', async () => {
                        await tradingPage.fillBuyForm({
                            amount: fiatAmount,
                            selectReceiveAddress: async () => {
                                await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                                    symbol: btcSymbol,
                                    atIndex: 1,
                                });
                            },
                        });
                    });

                    await test.step('Fiat entry requests quotes in fiat and refills crypto', async () => {
                        const request: BuyTradeQuoteRequest = (await quotesRequest).postDataJSON();
                        expect(request.wantCrypto).toBe(false);
                        expect(request.fiatStringAmount).toBe(fiatAmount);
                        await expect(tradingPage.inputs.cryptoAmount).toHaveValue(/[1-9]/);
                    });

                    let receiveAmount: string;

                    await test.step('Form CTA shows Continue', async () => {
                        await expect(tradingPage.buyBestOfferButton).toHaveTranslation(
                            'TR_CONTINUE',
                        );
                    });

                    await test.step('Continue to the preview showing provider name and KYC warning', async () => {
                        receiveAmount = await tradingPage.inputs.cryptoAmount.inputValue();
                        const providerName =
                            await tradingPage.quotes.selectedProviderName.innerText();

                        await tradingPage.buyBestOfferButton.click();

                        await expect(tradingPage.confirmation.buyButton).toHaveTranslation(
                            'TR_TRADING_BUY_VIA',
                            {
                                values: { providerName },
                            },
                        );
                        await expect(
                            tradingPage.confirmation.buyButton.locator('svg'),
                        ).toBeVisible();
                        await expect(tradingPage.kycWarning).toBeVisible();

                        await expect(tradingPage.confirmation.fiatAmount).toHaveText(
                            formattedFiatAmount,
                        );
                        await expect(tradingPage.confirmation.cryptoAmount).toHaveText(
                            `${receiveAmount} BTC`,
                        );
                        await expect(tradingPage.confirmation.provider).toHaveText(providerName);
                        await expect(tradingPage.confirmation.paymentMethod).toHaveTranslation(
                            'TR_PAYMENT_METHOD_CREDITCARD',
                        );
                        await expect(tradingPage.confirmation.receiveAccount).toContainText(
                            receiveAccountLabel,
                        );
                    });

                    let providerName: string;

                    await test.step('Confirm the trade and get redirected to transaction detail', async () => {
                        await page.clock.install();
                        await tradingPage.confirmation.buyButton.click();

                        const { exchange } = await tradingResponses.buy.trade();
                        providerName = await tradingResponses.buy.companyName(exchange);

                        await tradingPage.waitForRedirectCompletion();

                        await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                            'TR_BUY_DETAIL_WAITING_FOR_USER_TITLE',
                        );
                    });

                    await test.step('Wait for the watch refresh and status change to Approved', async () => {
                        await tradingMock.advanceStatus('SUCCESS');

                        await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                            'TR_BUY_DETAIL_COMPLETE_TITLE',
                        );
                        await expect(tradingPage.confirmation.fiatCurrency).toHaveText(
                            fiatCurrency,
                        );
                        await expect(tradingPage.confirmation.fiatAmount).toHaveText(
                            detailFiatAmount,
                        );
                        await expect(tradingPage.confirmation.cryptoAmount).toHaveText(
                            `${receiveAmount} BTC`,
                        );
                        await expect(tradingPage.confirmation.provider).toHaveText(providerName);
                        await expect(tradingPage.confirmation.paymentMethod).toHaveTranslation(
                            'TR_PAYMENT_METHOD_CREDITCARD',
                        );
                        await expect(tradingPage.confirmation.receiveAccount).toContainText(
                            receiveAccountLabel,
                        );
                    });

                    await test.step('Return to account buy form', async () => {
                        await tradingPage.backToAccountButton('Buy').click();
                        await tradingPage.verifyBuyFormOpened(/BTC/);
                    });
                },
            );
        },
    );
}
