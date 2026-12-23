import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { sellStatusFlow } from '../../fixtures/trading/statusFlow';
import { formatAddressWithNewlines } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const ethSymbol = asNetworkSymbol('eth');

const sendAmount = '60';
const tokenSymbol = 'USDC';
const tokenDecimals = 6;
const tokenId = 'eth-0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const formattedSendAmount = `${localizeNumber(sendAmount)} ${tokenSymbol}`;
const accountLabel = 'EVM #3';

// Live Invity never hands out a deposit address for a payment its provider page never initiated,
// so the test supplies one. It is an address of this same wallet: the broadcast is already blocked
// by the backend, and a self-owned address means even a regression there could not move funds out.
const depositAddress = '0xF93b32f856d44B7E4AcFa209862f43b8f49bAb67';

test.describe('Trading - Sell ETH token', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('sell');
            await tradingMock.rewriteProviderRedirect();
            await tradingMock.setWatchFields({ destinationAddress: depositAddress });
            await tradingMock.setStatus('SEND_CRYPTO');
            const ethBackend = await tradingMock.startBackend(ethSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [{ symbol: ethSymbol, backend: ethBackend }],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openAccount({ symbol: ethSymbol, atIndex: 2 });
            await walletPage.openSellGlobalButton.click();
            await walletPage.evmNetworkOption(ethSymbol).click();
        },
    );

    test(
        'Sell Ethereum token USDC for best offer',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({
            tradingPage,
            page,
            device,
            devicePrompt,
            tradingMock,
            toastSection,
            tradingResponses,
        }) => {
            await test.step('Select USDC on Ethereum and fill in a sell request', async () => {
                await tradingPage.waitForFormReset('sell');
                await tradingPage.assetPicker.selectSellAsset({
                    networkFilter: 'eth',
                    networkSymbol: ethSymbol,
                    tokenSymbol,
                    searchFilter: tokenSymbol,
                    accountIndex: 2,
                });
                await expect(tradingPage.inputs.youPayAssetSymbol).toHaveText(tokenSymbol);
                await tradingPage.fillSellForm({
                    cryptoAmount: sendAmount,
                    networkSymbolOrTokenId: tokenId,
                });
            });

            await test.step('Review the offer and its network fee', async () => {
                await tradingPage.sellBestOfferButton.click();
                await tradingPage.fees.expectNetworkFeeCalculated();
            });

            let providerName: string;

            await test.step('Continue with the provider and return', async () => {
                await tradingPage.continueSellWithProvider();
            });

            await test.step('Verify all confirmation values', async () => {
                const { exchange, cryptoStringAmount, fiatStringAmount } =
                    await tradingResponses.sell.trade();
                providerName = await tradingResponses.sell.companyName(exchange);

                await expect(tradingPage.confirmation.provider).toHaveText(providerName);
                await expect(tradingPage.confirmation.paymentMethod).toHaveTranslation(
                    'TR_PAYMENT_METHOD_CREDITCARD',
                );
                await expect(tradingPage.confirmation.sendAccount).toContainText(accountLabel);
                // Providers pad differently ("50.00000000"), so both amounts are normalised the way
                // the panel formats them rather than compared to the raw strings. The panel always
                // renders the fiat amount with two decimals, including a trailing zero.
                await expect(tradingPage.confirmation.cryptoAmount).toHaveText(
                    `${localizeNumber(cryptoStringAmount)} ${tokenSymbol}`,
                );
                await expect(tradingPage.confirmation.fiatAmount).toHaveText(
                    `€${localizeNumber(fiatStringAmount, 'en-US', 2, 2)}`,
                );
            });

            await test.step('Verify recipient on prompt and device', async () => {
                await tradingPage.confirmation.openConfirmAndSendModal();

                await expect(devicePrompt.header.accountLabel).toHaveText(accountLabel);
                await expect(devicePrompt.outputValueOf('address')).toHaveText(
                    formatAddressWithNewlines(depositAddress),
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [transformAddress(depositAddress, 'evmTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Address', subtitle: 'Recipient' },
                        body: [transformAddress(depositAddress, 'evmTetragrams')],
                    },
                });
                await devicePrompt.waitForPromptAndConfirm();
            });

            await test.step('Verify amount and fee on prompt and device', async () => {
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    formattedSendAmount,
                );
                // The token transfer pays its fee in ETH at the live estimate, so the modal value is
                // the source of truth and the device only has to agree with it.
                const reviewFee = await devicePrompt.cryptoAmountOf('fee').innerText();
                if (!reviewFee) {
                    throw new Error(
                        'Review fee amount was not displayed on the confirmation modal',
                    );
                }
                const maxFeeWrapped = device.wrapText(`${reviewFee} ETH`, { isAmount: true });
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [['Amount'], [formattedSendAmount], ['Maximum fee'], maxFeeWrapped],
                        actions: { right_button: 'Hold to sign' },
                    },
                    T3T1: {
                        header: { title: 'Summary' },
                        body: [['Amount'], [formattedSendAmount], ['Maximum fee'], maxFeeWrapped],
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                await expect(devicePrompt.sendButton).toBeEnabled();
            });

            await test.step('Send crypto to provider (broadcast blocked by mock)', async () => {
                await page.clock.install();
                await devicePrompt.sendButton.click();

                await expect(tradingPage.transactionDetailHeader).toHaveTranslation(
                    'TR_SELL_HEADER_TITLE',
                );
                await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                    'TR_TRADING_DETAIL_SENDING_TRANSACTION',
                );
                // Unlike the swap toast, this one carries the composed amount rather than the
                // provider's own formatting of it, so it matches the amount the test typed.
                await toastSection.verifyTxSentToast({
                    account: accountLabel,
                    amount: formattedSendAmount,
                    tokenDecimals,
                });

                // The row truncates the text, so the full txid is only in the id attribute.
                await expect(tradingPage.transactionDetailTxid).toHaveAttribute(
                    'id',
                    tradingMock.lastBroadcastTxid,
                );
            });

            for (const phase of sellStatusFlow) {
                await test.step(`Wait for status change to ${phase.status}`, async () => {
                    await tradingMock.advanceStatus(phase.status);
                    const values = phase.translationValues?.(providerName);
                    await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                        phase.translationKey,
                        { values },
                    );
                });
            }
        },
    );
});
