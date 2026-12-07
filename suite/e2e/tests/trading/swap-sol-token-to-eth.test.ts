import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { swapStatusFlow } from '../../fixtures/trading/statusFlow';
import { formatAddressWithNewlines } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const solSymbol = asNetworkSymbol('sol');
const ethSymbol = asNetworkSymbol('eth');

const sendAmount = '28';
const tokenSymbol = 'USDT';
const formattedSendAmount = `${localizeNumber(sendAmount)} ${tokenSymbol}`;
const sendAccountLabel = 'Solana #4';
const receiveAccountLabel = 'Ethereum #3';

test.describe('Trading - Swap', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            const solBackend = await tradingMock.startBackend(solSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [ethSymbol, { symbol: solSymbol, backend: solBackend }],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: solSymbol, atIndex: 3 });
        },
    );

    test(
        'Swap SOL USDT token to ETH',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, page, device, devicePrompt, tradingMock, tradingResponses }) => {
            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: sendAmount,
                    sellAsset: {
                        networkFilter: 'sol',
                        networkSymbol: solSymbol,
                        tokenSymbol,
                        accountIndex: 3,
                    },
                    buyAsset: {
                        searchFilter: 'Ethereum',
                        networkFilter: 'eth',
                        assetCryptoId: getCryptoId(ethSymbol),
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
                        header: { title: 'Recipient' },
                        body: [transformAddress(sendAddress, 'fourTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                });
                await devicePrompt.waitForPromptAndConfirm();
            });

            await test.step('Verify amount and fee on prompt and device', async () => {
                await expect(devicePrompt.cryptoAmountWithSymbolOf('total')).toHaveText(
                    formattedSendAmount,
                );
                await expect(devicePrompt.cryptoAmountOf('fee')).toHaveText(/^[\d,]+(\.\d+)?$/);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [
                            ['Amount'],
                            [formattedSendAmount],
                            ['Max fees and rent'],
                            // TODO: match the fee shown in Suite once BUG https://github.com/trezor/trezor-suite/issues/32840 is fixed
                            /^[\d,]+(\.\d+)? SOL$/,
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
                    `${receiveAmount} ETH`,
                );
                await expect(tradingPage.confirmation.provider).toHaveText(providerName);
            });
        },
    );
});
