import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

const sendAmount = '0.0001';
const customFee = '10';

test.describe('Trading - Swap fees Bitcoin', { tag: ['@T3T1', '@T3W1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, walletPage, settingsPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            // Backend is wired only as a broadcast guard; the test never gets past the device.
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
        'Swap custom fees for Bitcoin',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, device, tradingPage, devicePrompt }) => {
            let feeRate: string;

            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: sendAmount,
                    sellAsset: {
                        networkFilter: 'btc',
                        networkSymbol: btcSymbol,
                        accountIndex: 1,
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

            await test.step('Set a custom fee on the review step', async () => {
                await tradingPage.quotes.chooseCexOffer();
                await tradingPage.clickSwapBestOfferWithRetry();
                await page.expectReduxObjectNotToBeEmpty('wallet.trading.composedTransactionInfo');
                await tradingPage.fees.openNetworkFeeModal();
                await tradingPage.fees.switchModeButton('custom').click();
                await tradingPage.fees.customInput.fill(customFee);
                feeRate = await tradingPage.fees.getBitcoinFeeRate('custom');
                await tradingPage.fees.confirmNetworkFeeModal();
            });

            await test.step('Continue Swap flow towards Send section', async () => {
                await tradingPage.confirmation.openConfirmAndSendModal();
                await expect(devicePrompt.header.accountLabel).toHaveText('Bitcoin #2');
                const recipientAddress = (
                    await devicePrompt.outputValueOf('address').innerText()
                ).replace(/\s/g, '');
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [transformAddress(recipientAddress, 'fourTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Address', subtitle: 'Recipient #1' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [['Amount'], [`${sendAmount} BTC`]],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        header: { title: 'Amount', subtitle: 'Recipient #1' },
                        body: [[`${sendAmount} BTC`]],
                    },
                });
                await devicePrompt.waitForPromptAndClick();
            });

            await test.step('Verify fees on modal and emulator', async () => {
                const feeFromDeviceModal = await devicePrompt.cryptoAmountOf('fee').innerText();
                const totalAmount = new BigNumber(feeFromDeviceModal).plus(sendAmount).toString();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('total')).toHaveText(
                    `${totalAmount} BTC`,
                );
                await expect(devicePrompt.header.feeRateValue).toHaveText(feeRate);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [
                            ['Total amount'],
                            [`${totalAmount} BTC`],
                            ['incl. Transaction fee'],
                            [`${feeFromDeviceModal} BTC`],
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                    T3T1: {
                        header: { title: 'Summary' },
                    },
                });
            });

            await test.step('Verify Fee Info on emulator', async () => {
                await device.openFeeInfo({ buttonIndexT3W1: 2 });
                const feeRateOnDevice = `${new BigNumber(feeRate).toString()} sat/vB`;
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Fee info' },
                        body: [['Fee rate'], [feeRateOnDevice]],
                    },
                    T3T1: { footer: undefined },
                });
            });
        },
    );
});
