import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { swapStatusFlow } from '../../fixtures/trading/statusFlow';
import { formatAddressWithNewlines } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

const sendAmount = '0.0001';
const formattedSendAmount = `${localizeNumber(sendAmount)} BTC`;
const sendAccountLabel = 'Bitcoin #2';
const receiveAccountLabel = 'Ethereum #3';
const receiveTokenSymbol = 'USDC';

test.describe('Trading - Swap', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            const btcBackend = await tradingMock.startBackend(btcSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [{ symbol: btcSymbol, backend: btcBackend }, ethSymbol],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: btcSymbol, atIndex: 1 });
        },
    );

    test(
        'Swap BTC to ETH USDC token',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, page, device, devicePrompt, tradingMock, tradingResponses }) => {
            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: sendAmount,
                    sellAsset: {
                        networkSymbol: btcSymbol,
                        accountIndex: 1,
                    },
                    buyAsset: {
                        searchFilter: receiveTokenSymbol,
                        networkFilter: 'eth',
                        assetCryptoId: getCryptoId(
                            ethSymbol,
                            '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                        ),
                    },
                    selectReceiveAddress: async () => {
                        await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                            symbol: ethSymbol,
                            atIndex: 2,
                        });
                    },
                });
            });

            let receiveAmount: string;
            let providerName: string;

            await test.step('Confirm the Swap trade', async () => {
                await tradingPage.quotes.chooseCexOffer();
                receiveAmount = await tradingPage.inputs.receiveAmount.innerText();
                await page.expectReduxObjectNotToBeEmpty('wallet.trading.composedTransactionInfo');
                await tradingPage.clickSwapBestOfferWithRetry();
            });

            await test.step('Open modal and verify recipient on prompt and device', async () => {
                const { exchange, sendAddress } = await tradingResponses.swap.trade();
                providerName = await tradingResponses.swap.companyName(exchange);

                await tradingPage.confirmation.openConfirmAndSendModal();

                await expect(devicePrompt.header.accountLabel).toHaveText(sendAccountLabel);
                await expect(devicePrompt.outputValueOf('address')).toHaveText(
                    formatAddressWithNewlines(sendAddress),
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [transformAddress(sendAddress, 'fourTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Address', subtitle: 'Recipient #1' },
                    },
                });
                await devicePrompt.waitForPromptAndConfirm();
            });

            await test.step('Verify amount on prompt and device', async () => {
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    formattedSendAmount,
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [['Amount'], [formattedSendAmount]],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        header: { title: 'Amount', subtitle: 'Recipient #1' },
                        body: [[formattedSendAmount]],
                    },
                });
                await devicePrompt.waitForPromptAndConfirm();
            });

            await test.step('Verify total and fee on prompt and device', async () => {
                // The BTC fee is live; derive the total from it and crosscheck modal against device.
                await expect(devicePrompt.cryptoAmountOf('fee')).toHaveText(/\d/);
                const reviewFee = await devicePrompt.cryptoAmountOf('fee').innerText();
                const totalAmount = new BigNumber(reviewFee).plus(sendAmount).toString();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('total')).toHaveText(
                    `${totalAmount} BTC`,
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [
                            ['Total amount'],
                            [`${totalAmount} BTC`],
                            ['incl. Transaction fee'],
                            [`${reviewFee} BTC`],
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                    T3T1: {
                        header: { title: 'Summary' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                await expect(devicePrompt.sendButton).toBeEnabled();
            });

            await test.step('Send crypto to provider (broadcast blocked by mock)', async () => {
                await tradingMock.setStatus('SENDING');
                await page.clock.install();
                await devicePrompt.sendButton.click();

                const { sendStringAmount } = await tradingResponses.swap.trade();

                await tradingPage.verifySwapToast({
                    sendAccount: sendAccountLabel,
                    receiveAccount: receiveAccountLabel,
                    // The toast echoes the provider's formatting of the amount, not the one we typed.
                    sendAmount: sendStringAmount,
                    receiveAmount,
                });
            });

            for (const step of swapStatusFlow) {
                await test.step(`Wait for status change to ${step.status}`, async () => {
                    await tradingMock.advanceStatus(step.status);
                    const values = step.translationValues?.(providerName);
                    await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                        step.translationKey,
                        { values },
                    );
                });
            }

            await test.step('Verify transaction detail values', async () => {
                await expect(tradingPage.confirmation.sendCryptoAmount).toHaveText(
                    formattedSendAmount,
                );
                await expect(tradingPage.confirmation.receiveCryptoAmount).toHaveText(
                    `${receiveAmount} ${receiveTokenSymbol}`,
                );
                await expect(tradingPage.confirmation.provider).toHaveText(providerName);
            });
        },
    );
});
