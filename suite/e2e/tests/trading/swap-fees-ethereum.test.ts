import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');

const sendAmount = '0.005';
const formattedSendAmount = `${localizeNumber(sendAmount)} ETH`;
const gasLimit = '26000';
const maxFeePerGas = '2.67674454';
const maxFeePerGasRounded = new BigNumber(maxFeePerGas).decimalPlaces(4, BigNumber.ROUND_UP);
const maxPriorityFeePerGas = '1.375641927';
const maxPriorityFeePerGasRounded = new BigNumber(maxPriorityFeePerGas).decimalPlaces(
    4,
    BigNumber.ROUND_UP,
);

test.describe('Trading - Swap fees', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, walletPage, settingsPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            // Backend is wired only as a broadcast guard; the test never gets past the device.
            const ethBackend = await tradingMock.startBackend(ethSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [{ symbol: ethSymbol, backend: ethBackend }, btcSymbol],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: ethSymbol, atIndex: 2 });
        },
    );

    test(
        'Swap custom fees for Ethereum',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ page, device, tradingPage, devicePrompt }) => {
            await test.step('Fill in a Swap form', async () => {
                await tradingPage.fillSwapForm({
                    amount: sendAmount,
                    sellAsset: {
                        networkSymbol: ethSymbol,
                        accountIndex: 2,
                    },
                    buyAsset: {
                        searchFilter: 'Bitcoin',
                        networkFilter: 'btc',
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

            await test.step('Set custom fees on the review step', async () => {
                await tradingPage.quotes.chooseCexOffer();
                await tradingPage.clickSwapBestOfferWithRetry();
                await page.expectReduxObjectNotToBeEmpty('wallet.trading.composedTransactionInfo');
                await tradingPage.fees.setEthereumCustomFeesInNetworkFeeModal({
                    gasLimit,
                    maxFeePerGas,
                    maxPriorityFeePerGas,
                });
            });

            await test.step('Continue Swap flow towards Send section', async () => {
                await tradingPage.confirmation.openConfirmAndSendModal();
                await expect(devicePrompt.header.accountLabel).toHaveText('Ethereum #3');
                const recipientAddress = (
                    await devicePrompt.outputValueOf('address').innerText()
                ).replace(/\s/g, '');
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [transformAddress(recipientAddress, 'evmTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Address', subtitle: 'Recipient' },
                        body: [transformAddress(recipientAddress, 'evmTetragrams')],
                    },
                });
                await devicePrompt.waitForPromptAndClick();
            });

            const { ethereumMaximumFee, errorMessageMaxCalculation } =
                tradingPage.fees.calculateEthereumMaxFee({
                    gasLimit,
                    maxFeePerGas,
                });

            await test.step('Verify fees on modal and emulator', async () => {
                await expect(devicePrompt.header.gasLimitValue).toHaveText(gasLimit);
                await expect(devicePrompt.header.feePerGasValue).toHaveText(
                    `${maxFeePerGasRounded}`,
                );
                await expect(devicePrompt.header.priorityFeeValue).toHaveText(
                    `${maxPriorityFeePerGasRounded}`,
                );
                await expect(
                    devicePrompt.cryptoAmountWithSymbolOf('fee'),
                    errorMessageMaxCalculation,
                ).toHaveText(`${ethereumMaximumFee} ETH`);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [
                            ['Amount'],
                            [formattedSendAmount],
                            ['Maximum fee'],
                            device.wrapText(`${ethereumMaximumFee} ETH`, { isAmount: true }),
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                    T3T1: {
                        header: { title: 'Summary' },
                    },
                });
            });

            await test.step('Verify Fee Info on emulator', async () => {
                await device.openFeeInfo();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Fee info' },
                        body: [
                            ['Gas limit'],
                            [`${gasLimit} units`],
                            ['Max fee per gas'],
                            [`${maxFeePerGas} Gwei`],
                            ['Max priority fee'],
                            [`${maxPriorityFeePerGas} Gwei`],
                        ],
                    },
                    T3T1: {
                        footer: undefined,
                    },
                });
            });
        },
    );
});
