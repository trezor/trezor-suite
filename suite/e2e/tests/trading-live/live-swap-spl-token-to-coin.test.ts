import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const solSymbol = asNetworkSymbol('sol');

const tenMinutes = 10 * 60 * 1000;
const sendAmount = '7.77';
const sendTokenSymbol = 'USDT';
const sendAssetName = 'Tether';
const receiveAssetName = 'Solana';
const receiveCoinSymbol = 'SOL';
const formattedSendAmount = `${localizeNumber(sendAmount)} ${sendTokenSymbol}`;
const accountLabel = 'Solana #2';

// afterEach constants
const usdtTopUpThreshold = parseFloat(sendAmount) * 3;
const solFeeReserve = 0.05;
// Changelly blocklisted the live-test address, so the refill uses ChangeNOW for now.
const refillProvider = 'ChangeNOW';

// limiting number of runs due to fees onchain and nonce issues during teardown - by using specific model and FW tags
test.describe(
    'Live - Trading - Swap SPL token to coin via CEX',
    { tag: ['@skipOnPR', '@specificFirmware', '@T3W1', '@webOnly'] },
    () => {
        test.describe.configure({ retries: 0 });
        test.setTimeout(tenMinutes);
        test.use({
            deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true },
        });

        test.beforeEach(async ({ onboardingPage, dashboardPage, walletPage, settingsPage }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({ enableNetworks: [solSymbol] });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE_LIVE!);

            await walletPage.openSwapTrading({ symbol: solSymbol, atIndex: 1 });
        });

        test.afterEach(async ({ tradingPage, devicePrompt, walletPage }) => {
            // Only top up when USDT on Solana #2 has run low; otherwise leave the account as is.
            const usdtBalance = await walletPage.getTokenBalance({
                symbol: solSymbol,
                atIndex: 1,
                tokenName: sendAssetName,
            });
            if (usdtBalance >= usdtTopUpThreshold) {
                return;
            }

            await walletPage.openAccount({ symbol: solSymbol, atIndex: 1 });
            const balanceText = await walletPage.topPanelBalance.innerText();
            const solBalance = parseFloat(balanceText);

            // Swap all SOL except the fee reserve back to USDT.
            const sellableSol = solBalance - solFeeReserve;
            if (sellableSol <= 0) {
                return;
            }

            const swapBackAmount = sellableSol.toFixed(6);

            await walletPage.openSwapTrading({ symbol: solSymbol, atIndex: 1 });

            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: swapBackAmount,
                    sellAsset: {
                        searchFilter: 'Solana #2',
                        networkSymbol: solSymbol,
                        accountIndex: 1,
                    },
                    buyAsset: {
                        searchFilter: sendTokenSymbol,
                        networkFilter: 'sol',
                        assetCryptoId: getCryptoId(
                            solSymbol,
                            'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
                        ),
                    },
                    selectReceiveAddress: async () => {
                        await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                            symbol: solSymbol,
                            atIndex: 1,
                        });
                    },
                });
            });

            await test.step('Confirm the Swap trade', async () => {
                await expect(tradingPage.inputs.youGetAssetSymbol).toHaveText(sendTokenSymbol);
                await tradingPage.quotes.chooseDifferentOfferIfAvailable(refillProvider);
                await tradingPage.waitForSolanaFeesAndClickSwapBestOffer();
            });

            await test.step('Initiate send', async () => {
                await tradingPage.confirmation.initiateSendConfirmation();
            });

            await test.step('Send crypto to provider', async () => {
                await devicePrompt.sendButton.click();
            });
        });

        test(
            'Swap USDT to SOL via CEX',
            { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
            async ({ tradingPage, page, devicePrompt }) => {
                await test.step('Fill in a Swap form', async () => {
                    await tradingPage.fillSwapForm({
                        amount: sendAmount,
                        sellAsset: {
                            networkSymbol: solSymbol,
                            tokenSymbol: sendTokenSymbol,
                            accountIndex: 1,
                        },
                        buyAsset: {
                            searchFilter: receiveAssetName,
                            assetCryptoId: getCryptoId(solSymbol),
                        },
                        selectReceiveAddress: async () => {
                            await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                                symbol: solSymbol,
                                atIndex: 1,
                            });
                        },
                    });
                });

                let liveTradeAmounts: ReturnType<typeof tradingPage.waitForLiveTradeAmounts>;

                await test.step('Confirm the Swap trade', async () => {
                    await expect(tradingPage.inputs.youGetAssetSymbol).toHaveText(
                        receiveCoinSymbol,
                    );
                    await tradingPage.quotes.chooseCexOffer();
                    liveTradeAmounts = tradingPage.waitForLiveTradeAmounts();
                    await tradingPage.waitForSolanaFeesAndClickSwapBestOffer();
                });

                await test.step('Initiate send', async () => {
                    await tradingPage.confirmation.initiateSendConfirmation({
                        confirmAlsoToken: true,
                    });
                    await expect(devicePrompt.header.accountLabel).toHaveText(accountLabel);
                    await expect(devicePrompt.outputValueOf('address')).toHaveValidAddress(
                        solSymbol,
                    );
                    await expect(devicePrompt.cryptoAmountWithSymbolOf('total')).toHaveText(
                        formattedSendAmount,
                    );
                    await expect(devicePrompt.cryptoAmountOf('fee')).toHaveTextGreaterThan(0);
                });

                await test.step('Send crypto to provider', async () => {
                    const { receiveStringAmount } = await liveTradeAmounts;
                    await devicePrompt.sendButton.click();

                    await tradingPage.verifySwapToast({
                        sendAccount: accountLabel,
                        receiveAccount: accountLabel,
                        sendAmount,
                        receiveAmount: receiveStringAmount,
                    });

                    await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                        'TR_EXCHANGE_DETAIL_COMPLETE_TITLE',
                        { timeout: tenMinutes },
                    );
                });

                await test.step('Verify swap detail sidebar', async () => {
                    // "You pay" section
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.sendAccount)
                        .toContainText(accountLabel);
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.sendAssetName)
                        .toHaveText(sendAssetName);
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.sendNetworkName)
                        .toHaveText(receiveAssetName);
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.cryptoAmounts.first())
                        .toContainText(sendAmount);
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.cryptoAmounts.first())
                        .toContainText(sendTokenSymbol);

                    // "You get" section
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.receiveAccount)
                        .toContainText(accountLabel);
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.receiveAssetName)
                        .toHaveText(receiveAssetName);
                    await expect
                        .soft(tradingPage.transactionDetailSidebar.cryptoAmounts.last())
                        .toContainText(receiveCoinSymbol);

                    // Provider
                    await expect.soft(tradingPage.confirmation.provider).toBeVisible();

                    // Rate type (can be floating or fixed depending on provider)
                    await expect.soft(tradingPage.confirmation.exchangeType).toBeVisible();
                });

                await test.step('Return to account swap form', async () => {
                    await tradingPage.backToAccountButton('Swap').click();
                    await expect(
                        page.getByTestId('@trading/menu/wallet-trading-transactions'),
                    ).toBeVisible();
                });
            },
        );
    },
);
