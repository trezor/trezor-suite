import type { BuyTradeQuoteRequest } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { tradeEndpoint } from '../../fixtures/trading';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const fiatAmount = '1000';
const fiatCurrency = 'CZK';
const formattedFiatAmount = `${fiatCurrency} ${localizeNumber(fiatAmount, 'en-US', 2)}`;
const detailFiatAmount = localizeNumber(fiatAmount, 'en-US');
const receiveAccountLabel = 'Ethereum #3';

// TEMPORARY(POC): runs the buy tests on both variants of the tradingBuyForm experiment. Drop the legacy run together with LegacyTradingBuyForm.
for (const buyForm of ['legacy', 'rebuilt'] as const) {
    test.describe(
        `Trading - Buy Ethereum${buyForm === 'rebuilt' ? ' (rebuilt form)' : ''}`,
        { tag: ['@T3W1', '@T3T1'] },
        () => {
            test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

            test.beforeEach(
                async ({
                    onboardingPage,
                    settingsPage,
                    dashboardPage,
                    tradingMock,
                    tradingPage,
                }) => {
                    tradingMock.setTradeFlow('buy');
                    await tradingMock.rewriteProviderRedirect();
                    await tradingMock.setStatus('SUBMITTED');

                    await onboardingPage.completeOnboarding();
                    await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
                    await dashboardPage.deviceSwitchingOpenButton.click();
                    await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
                    if (buyForm === 'rebuilt') {
                        await tradingPage.enableRebuiltBuyForm();
                    }
                    await dashboardPage.navigateTo();
                },
            );

            test(
                'Enable Ethereum on account by buying it',

                { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
                async ({ page, walletPage, tradingPage, tradingMock, tradingResponses }) => {
                    let receiveAmount: string;
                    let providerName: string;
                    const quotesRequest = page.waitForRequest(tradeEndpoint.buyQuotes);

                    await test.step('Request to buy Ethereum', async () => {
                        await walletPage.openTradingGlobalButton.click();
                        await tradingPage.assetPicker.selectBuyAsset({
                            searchFilter: 'Ethereum',
                            networkFilter: 'eth',
                            assetCryptoId: getCryptoId(asNetworkSymbol('eth')),
                        });
                        await tradingPage.fillBuyForm({
                            amount: fiatAmount,
                            selectReceiveAddress: async () => {
                                await tradingPage.receiveAccount.activateNetworkForReceiveAccount({
                                    symbol: asNetworkSymbol('eth'),
                                    atIndex: 2,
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

                    await test.step('Continue to preview and confirm the trade', async () => {
                        receiveAmount = await tradingPage.inputs.cryptoAmount.inputValue();
                        providerName = await tradingPage.quotes.selectedProviderName.innerText();

                        await expect(tradingPage.buyBestOfferButton).toHaveTranslation(
                            'TR_CONTINUE',
                        );
                        await tradingPage.buyBestOfferButton.click();

                        await expect(tradingPage.confirmation.buyButton).toHaveTranslation(
                            'TR_TRADING_BUY_VIA',
                            { values: { providerName } },
                        );
                        await expect(tradingPage.kycWarning).toBeVisible();

                        await expect(tradingPage.confirmation.fiatAmount).toHaveText(
                            formattedFiatAmount,
                        );
                        await expect(tradingPage.confirmation.cryptoAmount).toHaveText(
                            `${receiveAmount} ETH`,
                        );
                        await expect(tradingPage.confirmation.provider).toHaveText(providerName);
                        await expect(tradingPage.confirmation.paymentMethod).toHaveTranslation(
                            'TR_PAYMENT_METHOD_CREDITCARD',
                        );
                        await expect(tradingPage.confirmation.receiveAccount).toContainText(
                            receiveAccountLabel,
                        );

                        await page.clock.install();
                        await tradingPage.confirmation.buyButton.click();

                        const { exchange } = await tradingResponses.buy.trade();
                        expect(await tradingResponses.buy.companyName(exchange)).toBe(providerName);
                    });

                    await tradingPage.waitForRedirectCompletion();

                    await test.step('Verify transaction detail', async () => {
                        await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                            'TR_BUY_DETAIL_WAITING_FOR_USER_TITLE',
                        );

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
                            `${receiveAmount} ETH`,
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
                        await tradingPage.verifyBuyFormOpened(/BTC|ETH/);
                    });
                },
            );
        },
    );
}
