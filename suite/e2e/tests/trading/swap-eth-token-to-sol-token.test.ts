import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { swapStatusFlow } from '../../fixtures/trading/statusFlow';
import { formatAddressWithNewlines, toExactAmount } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const ethSymbol = asNetworkSymbol('eth');
const solSymbol = asNetworkSymbol('sol');

const sendAmount = '60';
const sourceTokenSymbol = 'USDC';
const formattedSendAmount = `${localizeNumber(sendAmount)} ${sourceTokenSymbol}`;
const sendAccountLabel = 'Ethereum #3';
const receiveAccountLabel = 'Solana #4';
const receiveTokenSymbol = 'USDT';
const receiveTokenDecimals = 6;

test.describe('Trading - Swap', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            const ethBackend = await tradingMock.startBackend(ethSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [{ symbol: ethSymbol, backend: ethBackend }, solSymbol],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: ethSymbol, atIndex: 2 });
        },
    );

    test(
        'Swap ETH USDC token to SOL USDT token',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, page, device, devicePrompt, tradingMock, tradingResponses }) => {
            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: sendAmount,
                    sellAsset: {
                        networkSymbol: ethSymbol,
                        tokenSymbol: sourceTokenSymbol,
                        accountIndex: 2,
                    },
                    buyAsset: {
                        searchFilter: receiveTokenSymbol,
                        networkFilter: 'sol',
                        assetCryptoId: getCryptoId(
                            solSymbol,
                            'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
                        ),
                    },
                    selectReceiveAddress: async () => {
                        await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                            symbol: solSymbol,
                            atIndex: 3,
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
                        body: [transformAddress(sendAddress, 'evmTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Address', subtitle: 'Recipient' },
                        body: [transformAddress(sendAddress, 'evmTetragrams')],
                    },
                });
                await devicePrompt.waitForPromptAndConfirm();
            });

            await test.step('Verify amount and fee on prompt and device', async () => {
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    formattedSendAmount,
                );
                // The EVM max fee is live; we just crosscheck modal and device.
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
                    `${toExactAmount(receiveAmount, receiveTokenDecimals)} ${receiveTokenSymbol}`,
                );
                await expect(tradingPage.confirmation.provider).toHaveText(providerName);
            });
        },
    );
});
