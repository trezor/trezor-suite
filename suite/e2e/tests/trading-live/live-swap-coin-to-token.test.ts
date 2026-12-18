import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const solSymbol = asNetworkSymbol('sol');
const baseSymbol = asNetworkSymbol('base');

const tenMinutes = 10 * 60 * 1000;
const sendAmount = '0.053329';
const formattedSendAmount = `${localizeNumber(sendAmount)} SOL`;
const accountLabel = 'Solana #1';

// limiting number of runs due to fees onchain and nonce issues during teardown - by using specific model and FW tags
test.describe(
    'Live - Trading - Swap coin to token',
    { tag: ['@skipOnPR', '@specificFirmware', '@T3W1', '@webOnly'] },
    () => {
        test.describe.configure({ retries: 0 });
        test.setTimeout(tenMinutes);
        test.use({
            deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true },
        });

        test.beforeEach(async ({ onboardingPage, dashboardPage, walletPage, settingsPage }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({ enableNetworks: [solSymbol, baseSymbol] });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE_LIVE!);

            await walletPage.openSwapTrading({ symbol: solSymbol, atIndex: 0 });
        });

        test.afterEach(async ({ tradingPage, devicePrompt, walletPage }) => {
            const usdcBalanceValue = await walletPage.getTokenBalance({
                symbol: baseSymbol,
                atIndex: 0,
                tokenName: 'USD Coin',
            });
            if (usdcBalanceValue < 20) {
                return;
            }

            const lowerUsdcBalanceValue = usdcBalanceValue - 0.5;

            await walletPage.openSwapTrading({ symbol: baseSymbol, atIndex: 0 });

            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: lowerUsdcBalanceValue.toString(),
                    sellAsset: {
                        searchFilter: 'USDC',
                        networkSymbol: baseSymbol,
                        tokenSymbol: 'USDC',
                    },
                    buyAsset: {
                        searchFilter: 'Solana',
                        assetCryptoId: getCryptoId(solSymbol),
                    },

                    selectReceiveAddress: async () => {
                        await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                            symbol: solSymbol,
                            atIndex: 0,
                        });
                    },
                });
            });

            await test.step('Confirm the Swap trade', async () => {
                await expect(tradingPage.inputs.youGetAssetSymbol).toHaveText('SOL');
                await expect(tradingPage.inputs.receiveAmount).toHaveText(/^[\d,]+(\.\d+)?$/);
                await tradingPage.swapBestOfferButton.click();
            });

            await test.step('Initiate send', async () => {
                await tradingPage.confirmation.initiateSendConfirmation();
            });

            await test.step('Send crypto to provider', async () => {
                await devicePrompt.sendButton.click();
            });
        });

        test(
            'Swap Solana to USDC',
            { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
            async ({ tradingPage, page, devicePrompt }) => {
                await test.step('Fill in a Swap form', async () => {
                    await tradingPage.fillSwapForm({
                        amount: sendAmount,
                        sellAsset: {
                            searchFilter: 'Solana #1',
                            networkSymbol: solSymbol,
                        },
                        buyAsset: {
                            searchFilter: 'USDC',
                            networkFilter: 'base',
                            assetCryptoId: getCryptoId(
                                baseSymbol,
                                '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
                            ),
                        },

                        selectReceiveAddress: async () => {
                            await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                                symbol: baseSymbol,
                                atIndex: 0,
                            });
                        },
                    });
                });

                let receiveAmount: string;

                await test.step('Confirm the Swap trade', async () => {
                    await tradingPage.quotes.chooseCexOffer();
                    await expect(tradingPage.inputs.youGetAssetSymbol).toHaveText('USDC');
                    await expect(tradingPage.inputs.receiveAmount).toHaveText(/^[\d,]+(\.\d+)?$/);
                    const receiveAmountUnformated =
                        await tradingPage.inputs.receiveAmount.innerText();
                    receiveAmount = localizeNumber(receiveAmountUnformated);
                    await tradingPage.waitForSolanaFeesAndClickSwapBestOffer();
                });

                await test.step('Initiate send', async () => {
                    await tradingPage.confirmation.initiateSendConfirmation();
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
                    await devicePrompt.sendButton.click();

                    await tradingPage.verifySwapToast({
                        sendAccount: accountLabel,
                        receiveAccount: 'Base #1',
                        sendAmount,
                        receiveAmount,
                    });

                    await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                        'TR_EXCHANGE_DETAIL_COMPLETE_TITLE',
                        { timeout: tenMinutes },
                    );
                    await expect(tradingPage.confirmation.cryptoAmount.first()).toHaveText(
                        formattedSendAmount,
                    );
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
