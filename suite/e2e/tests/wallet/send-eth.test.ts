import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { formatAddressWithNewlines } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const sendAddress = '0xdcaB74E62b9D08a9f8Fa4A3Ccb5c46AE039C9d7C';
const formattedSendAddress = formatAddressWithNewlines(sendAddress);
const sendAmount = '0.008';
const formattedSendAmount = `${localizeNumber(sendAmount)} ETH`;
const gasLimit = '26000';
const maxFeePerGas = '2.67674454';
const maxFeePerGasRounded = new BigNumber(maxFeePerGas).decimalPlaces(4, BigNumber.ROUND_UP);
const maxPriorityFeePerGas = '1.375641927';
const maxPriorityFeePerGasRounded = new BigNumber(maxPriorityFeePerGas).decimalPlaces(
    4,
    BigNumber.ROUND_UP,
);

test.describe('Send Eth', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true } });

    test.beforeEach(async ({ onboardingPage, dashboardPage, walletPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('eth')] });
        await dashboardPage.deviceSwitchingOpenButton.click();
        await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
        await walletPage.openAccount({
            symbol: asNetworkSymbol('eth'),
            type: 'normal',
            atIndex: 2,
        });
    });

    test(
        'User can initiate ethereum sending',
        { annotation: createTestAnnotation({ stream: TestStream.Network }) },
        async ({ device, devicePrompt, walletPage, tradingPage }) => {
            await test.step('Fill in a Send form', async () => {
                await walletPage.openSendFormButton.click();
                await walletPage.assetPicker
                    .sendOption({
                        accountSymbol: asNetworkSymbol('eth'),
                        accountType: 'normal',
                        index: 2,
                    })
                    .click();
                // Race condition 1:5, if input is filled before form completely loads then
                // input will be cleared and test will fail. As a workaround we wait for fees to be loaded.
                // Seems to be resolved as fees do not load until form is filled
                //await tradingPage.fees.expectEthereumFeeCalculated();
                await tradingPage.sendAddressInput.fill(sendAddress);
                await tradingPage.sendAmountInput.fill(sendAmount);
                await tradingPage.fees.setEthereumCustomFees({
                    gasLimit,
                    maxFeePerGas,
                    maxPriorityFeePerGas,
                });
            });

            const { ethereumMaximumFee, errorMessageMaxCalculation } =
                tradingPage.fees.calculateEthereumMaxFee({
                    gasLimit,
                    maxFeePerGas,
                });

            await test.step('Verify Recipient address', async () => {
                await tradingPage.sendButton.click();
                await expect(devicePrompt.header.accountLabel).toHaveText('EVM #3');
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
            });

            await test.step('Verify Total including fee', async () => {
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.outputValueOf('address')).toHaveText(
                    formattedSendAddress,
                );
                await expect(devicePrompt.header.gasLimitValue).toHaveText(gasLimit);
                await expect(devicePrompt.header.feePerGasValue).toHaveText(
                    `${maxFeePerGasRounded}`,
                );
                await expect(devicePrompt.header.priorityFeeValue).toHaveText(
                    `${maxPriorityFeePerGasRounded}`,
                );
                await expect(devicePrompt.cryptoAmountOf('amount')).toHaveText(sendAmount);
                await expect(
                    devicePrompt.cryptoAmountOf('fee'),
                    errorMessageMaxCalculation,
                ).toHaveText(ethereumMaximumFee);
                const maxFeeWrapped = device.wrapText(`${ethereumMaximumFee} ETH`, {
                    isAmount: true,
                });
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
