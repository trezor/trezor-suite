import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    buyQuotesNegativeCryptoMin,
    buyQuotesNegativeMax,
    buyQuotesNegativeMin,
    tradeEndpoint,
} from '../../fixtures/trading';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

test.describe(
    'Trading - Buy Negative scenarios',
    { tag: ['@webOnly', '@T3W1', '@T3T1', '@optional'] },
    () => {
        test.beforeEach(async ({ onboardingPage, settingsPage, dashboardPage }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
            await dashboardPage.navigateTo();
        });

        test(
            'Buy form handles input limits and empty quotes',
            { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
            async ({ page, walletPage, tradingPage }) => {
                await test.step('Navigate to Buy form and wait for it to be loaded', async () => {
                    await walletPage.openTradingGlobalButton.click();

                    await expect(tradingPage.inputs.fiatAmount).toHaveValue(''); // waits for trading form to load
                    await tradingPage.assetPicker.openBuyModal.click({ trial: true }); // checking actionability of the dropdown, which means page is properly loaded

                    await tradingPage.inputs.selectFiatCurrency('eur');
                });

                await test.step('Input amount above maximum', async () => {
                    await page.route(tradeEndpoint.buyQuotes, async route => {
                        await route.fulfill({ json: buyQuotesNegativeMax });
                    });
                    await expect(page.getByText('Receive account')).toBeVisible();
                    await tradingPage.inputs.fiatAmount.fill('1000000000');
                    await expect(tradingPage.inputs.youPayError).toHaveTranslation(
                        'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
                        { values: { maximum: '€5,000,000.00' } },
                    );
                    await expect(tradingPage.buyBestOfferButton).toBeHidden();
                });

                await test.step('Input amount below minimum', async () => {
                    await page.route(tradeEndpoint.buyQuotes, async route => {
                        await route.fulfill({ json: buyQuotesNegativeMin });
                    });
                    await expect(page.getByText('Receive account')).toBeVisible();
                    await tradingPage.inputs.fiatAmount.fill('0.01');
                    await expect(tradingPage.inputs.youPayError).toHaveTranslation(
                        'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
                        { values: { minimum: '€96.61' } },
                    );
                    await expect(tradingPage.buyBestOfferButton).toBeHidden();
                });

                await test.step('Crypto error shows on the You get card, not You pay', async () => {
                    await page.route(tradeEndpoint.buyQuotes, async route => {
                        await route.fulfill({ json: buyQuotesNegativeCryptoMin });
                    });
                    await tradingPage.inputs.cryptoAmount.fill('0.00001');
                    await expect(tradingPage.inputs.youGetError).toHaveTranslation(
                        'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
                        { values: { minimum: '0.00005 BTC' } },
                    );
                    await expect(tradingPage.inputs.youPayError).toBeHidden();
                    await expect(tradingPage.buyBestOfferButton).toBeHidden();
                });

                await test.step('Empty quotes', async () => {
                    await page.route(tradeEndpoint.buyQuotes, async route => {
                        await route.fulfill({ json: {} });
                    });
                    await expect(page.getByText('Receive account')).toBeVisible();
                    await tradingPage.inputs.fiatAmount.fill('5000');
                    await expect(page.getByTestId('trading-offer-found-none')).toBeVisible();
                    await expect(tradingPage.buyBestOfferButton).toBeHidden();
                    await expect(tradingPage.quotes.selectedProvider).toBeHidden();
                    await expect(page.getByTestId('trading-offer-found-none')).toBeVisible();
                });
            },
        );
    },
);
