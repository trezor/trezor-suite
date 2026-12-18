import { getCryptoId } from '@suite-common/trading';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { swapStatusFlow } from '../../fixtures/trading/statusFlow';
import { formatAddressWithNewlines, isWebProject } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const solSymbol = asNetworkSymbol('sol');
const btcSymbol = asNetworkSymbol('btc');

const sendAmount = '0.12';
const formattedSendAmount = `${localizeNumber(sendAmount)} SOL`;
const accountLabel = 'Solana #4';

test.describe('Trading - Swap', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            await tradingMock.mockProviderStatusPage();
            const solBackend = await tradingMock.startBackend(solSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [btcSymbol, { symbol: solSymbol, backend: solBackend }],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: solSymbol, atIndex: 3 });
        },
    );

    test(
        'Swap SOL to BTC',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({
            tradingPage,
            page,
            device,
            devicePrompt,
            tradingMock,
            tradingResponses,
            target,
        }) => {
            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: sendAmount,
                    sellAsset: {
                        searchFilter: accountLabel,
                        networkSymbol: solSymbol,
                        accountIndex: 3,
                    },
                    buyAsset: {
                        searchFilter: 'Bitcoin',
                        assetCryptoId: getCryptoId(btcSymbol),
                    },
                    selectReceiveAddress: async () => {
                        await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                            symbol: btcSymbol,
                            atIndex: 1,
                        });
                    },
                });
            });

            let receiveAmount: string;
            let providerName: string;
            let solanaFee: string;

            await test.step('Confirm the Swap trade', async () => {
                await tradingPage.quotes.chooseCexOffer();
                receiveAmount = await tradingPage.inputs.receiveAmount.innerText();
                await page.expectReduxObjectNotToBeEmpty('wallet.trading.composedTransactionInfo');
                const composedFee = await page.getReduxObject(
                    'wallet.trading.composedTransactionInfo.composed.fee',
                );
                solanaFee = subunitsToUnits({
                    value: asAmountSubunit(new BigNumber(composedFee)),
                    symbol: asNetworkSymbol('sol'),
                }).toFixed();
                await tradingPage.clickSwapBestOfferWithRetry();
            });

            await test.step('Open the review modal', async () => {
                const { exchange } = await tradingResponses.swap.trade();
                providerName = await tradingResponses.swap.companyName(exchange);

                await page.clock.install();
                await tradingPage.confirmation.openConfirmAndSendModal();
            });

            // Recurring bug: https://github.com/trezor/trezor-suite/issues/25963
            // Recurring bug: https://github.com/trezor/trezor-suite/issues/27555
            await test.step('Retry signing after the transaction validity expires', async () => {
                await devicePrompt.confirmOnDevicePromptIsShown();
                await page.clock.fastForward('01:00');
                await devicePrompt.txExpiredTryAgainButton.click();
            });

            await test.step('Verify recipient on prompt and device', async () => {
                const { sendAddress } = await tradingResponses.swap.trade();

                await expect(devicePrompt.header.accountLabel).toHaveText(accountLabel);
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
                await expect(devicePrompt.cryptoAmountOf('fee')).toHaveText(solanaFee);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [
                            ['Amount'],
                            [formattedSendAmount],
                            ['Transaction fee'],
                            device.wrapText(`${solanaFee} SOL`, { wrapByWords: true }),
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
                await devicePrompt.sendButton.click();

                const { sendStringAmount } = await tradingResponses.swap.trade();

                await tradingPage.verifySwapToast({
                    sendAccount: accountLabel,
                    receiveAccount: 'Bitcoin #2',
                    // The toast echoes the provider's formatting of the amount, not the one we typed.
                    sendAmount: sendStringAmount,
                    receiveAmount,
                });
            });

            for (const phase of swapStatusFlow) {
                await test.step(`Wait for status change to ${phase.status}`, async () => {
                    await tradingMock.advanceStatus(phase.status);
                    const values = phase.translationValues?.(providerName);
                    await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                        phase.translationKey,
                        { values },
                    );
                });

                if (phase.status === 'CONVERTING' && isWebProject(target)) {
                    await test.step('Support banner link opens the mocked provider page', async () => {
                        const statusLink = page.locator('a[href*="mocked.partner.site"]');
                        // eslint-disable-next-line playwright/no-conditional-expect
                        await expect(statusLink).toBeVisible({ timeout: 10_000 });
                        const providerPagePromise = page.context().waitForEvent('page');
                        await statusLink.click();
                        const providerTab = await providerPagePromise;
                        // eslint-disable-next-line playwright/no-conditional-expect
                        await expect(providerTab).toHaveURL(/mocked\.partner\.site\/orders\//);
                        await providerTab.close();
                    });
                }
            }

            await test.step('Verify transaction detail values', async () => {
                await expect(tradingPage.confirmation.sendCryptoAmount).toHaveText(
                    formattedSendAmount,
                );
                await expect(tradingPage.confirmation.receiveCryptoAmount).toHaveText(
                    `${receiveAmount} BTC`,
                );
                await expect(tradingPage.confirmation.provider).toHaveText(providerName);
            });
        },
    );
});
