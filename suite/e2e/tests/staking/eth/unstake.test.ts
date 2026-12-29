import { parseEther, toHex } from 'viem';

import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import ETH_BASE_TX from '../../../fixtures/staking/eth-base-tx.json';
import ETH_UNSTAKE_CONFIRMED_TX from '../../../fixtures/staking/eth-unstake-confirmed-tx.json';
import ETH_UNSTAKE_PENDING_TX from '../../../fixtures/staking/eth-unstake-pending-tx.json';
import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');

const CLAIM_TXID = '0x2222222222222222222222222222222222222222222222222222222222222222';

test.describe('ETH unstaking and claim', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(
        async ({
            onboardingPage,
            settingsPage,
            blockbookMock,
            earnStakingApiMock: _earnStakingApiMock,
        }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.navigateTo('coins');
            await blockbookMock.start('eth');

            await settingsPage.changeNetworks({
                enableNetworks: [
                    { symbol: ethSymbol, backend: { type: 'blockbook', url: blockbookMock.url } },
                ],
            });
        },
    );

    test(
        'unstake and claim on ETH account',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can unstake and claim on his Ethereum account.',
                category: TestCategory.ETH,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({ page, device, walletPage, stakingSection, devicePrompt, blockbookMock }) => {
            await test.step('Check staking position page', async () => {
                await page.clock.install();
                await walletPage.openAccount({ symbol: ethSymbol, type: 'normal', atIndex: 0 });
                await stakingSection.openStakingPosition({ symbol: ethSymbol });
                // The amounts join their symbol with a non-breaking space; the pending stake is not
                // in the staked balance until it activates.
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: '300.00\u00A0ETH',
                        staked: '3,234.00\u00A0ETH',
                        rewards: '234.00\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
            });

            await test.step('Open unstaking form', async () => {
                blockbookMock.setRpcCallResponse(toHex(parseEther('0.5'), { size: 32 }));
                await stakingSection.unstakeButton.click();
                await expect(stakingSection.availableBalanceWithSymbol).toHaveText('3,234 ETH');
                await expect(stakingSection.cryptoInput).toHaveValue('3,234');
                await expect(stakingSection.instantEthEstimate).toContainTranslation(
                    'TR_EARN_STAKING_UNSTAKING_APPROXIMATE',
                );
                await expect(stakingSection.instantEthAmount).toHaveText('≈ 0.5 ETH');
            });

            await test.step('Clear the estimate for an empty amount and refresh it for the new amount', async () => {
                await stakingSection.cryptoInput.clear();
                await expect(stakingSection.modalUnstakeButton).toBeDisabled();
                await expect(stakingSection.instantEthEstimate).toBeHidden();

                blockbookMock.setRpcCallResponse(toHex(parseEther('0.25'), { size: 32 }));
                await stakingSection.cryptoInput.fill('1');
                await expect(stakingSection.instantEthAmount).toHaveText('≈ 0.25 ETH');

                blockbookMock.setRpcCallResponse(toHex(parseEther('0.125'), { size: 32 }));
                await stakingSection.cryptoInput.fill('3234');
                await expect(stakingSection.cryptoInput).toHaveValue('3,234');
                await expect(stakingSection.instantEthAmount).toHaveText('≈ 0.12 ETH');
            });

            await test.step('Initiate unstaking and confirm on device', async () => {
                await stakingSection.modalUnstakeButton.click();
                await expect(devicePrompt.outputValueOf('data')).toHaveTranslation(
                    'TR_EARN_STAKING_UNSTAKE_FROM_EVERSTAKE',
                    { values: { displaySymbol: 'ETH' } },
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Unstake' },
                        body: [['Unstake ETH', '\n', 'from', '\n', 'Everstake?']],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        body: [['Unstake ETH from', '\n', 'Everstake?']],
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    '3,234 ETH',
                );
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    '0.000290278609719 ETH',
                );
                const feeMaxWrapped = device.wrapText('0.000290278609719 ETH', {
                    isAmount: true,
                });
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Unstake' },
                        body: [['Amount'], ['3,234 ETH'], ['Maximum fee'], feeMaxWrapped],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
            });

            await test.step('Unstake all available', async () => {
                blockbookMock.updateAccountState({
                    transactions: [ETH_UNSTAKE_PENDING_TX, ETH_BASE_TX],
                    unconfirmedTxs: 1,
                    txs: 2,
                    nonTokenTxs: 2,
                    nonce: '2',
                });
                await devicePrompt.sendButton.click();
                await stakingSection.verifyStakingToast({ type: 'unstaked' });
            });

            await test.step('Verify pending transaction', async () => {
                await expect(stakingSection.pendingTransactionText).toBeVisible();
                await expect(stakingSection.speedUpButton).toBeEnabled();
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: '300.00\u00A0ETH',
                        staked: '3,234.00\u00A0ETH',
                        rewards: '234.00\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
            });

            await test.step('Wait for transaction confirmation and not being able to unstake more', async () => {
                blockbookMock.updateAccountState({
                    transactions: [ETH_UNSTAKE_CONFIRMED_TX, ETH_BASE_TX],
                    unconfirmedTxs: 0,
                    stakingPools: [
                        {
                            contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                            name: 'Everstake',
                            pendingBalance: '100000000000000000000',
                            pendingDepositedBalance: '200000000000000000000',
                            depositedBalance: '0', // Decreases by 3000
                            withdrawTotalAmount: '3234000000000000000000', // Increases by 3234
                            claimableAmount: '0',
                            restakedReward: '0', // Decreases by 234
                            autocompoundBalance: '0', // Decreases by 3234
                        },
                    ],
                });
                await page.clock.fastForward(stakingSection.watchPeriod);
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: '300.00\u00A0ETH',
                        staked: '0\u00A0ETH',
                        rewards: '0\u00A0ETH',
                        unstaking: '3,234.00\u00A0ETH',
                    },
                });
                await expect(stakingSection.unstakeButton).toBeDisabled();
                await expect(stakingSection.pendingTransactionText).toBeHidden();
                await expect(stakingSection.speedUpButton).toBeHidden();
            });

            await test.step('Wait till amount can be claimed and claim it', async () => {
                blockbookMock.updateAccountState({
                    transactions: [ETH_UNSTAKE_CONFIRMED_TX, ETH_BASE_TX],
                    unconfirmedTxs: 0,
                    stakingPools: [
                        {
                            contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                            name: 'Everstake',
                            pendingBalance: '100000000000000000000',
                            pendingDepositedBalance: '200000000000000000000',
                            depositedBalance: '0',
                            withdrawTotalAmount: '3234000000000000000000',
                            claimableAmount: '3234000000000000000000', // Increases by 3234
                            restakedReward: '0',
                            autocompoundBalance: '0',
                        },
                    ],
                });
                await page.clock.fastForward(stakingSection.watchPeriod);
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: '300.00\u00A0ETH',
                        staked: '0\u00A0ETH',
                        rewards: '0\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
                await expect(stakingSection.withdrawAmount).toHaveText('3,234.00 ETH');
                await stakingSection.withdrawButton.click();
            });

            await test.step('Finish claiming', async () => {
                blockbookMock.setBroadcastTxid(CLAIM_TXID);
                await expect(stakingSection.claimModalAmount).toHaveText('3,234 ETH');
                await stakingSection.claimModalButton.click();
                await expect(devicePrompt.outputValueOf('data')).toHaveTranslation(
                    'TR_EARN_STAKING_CLAIM_FROM_EVERSTAKE',
                    { values: { displaySymbol: 'ETH' } },
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Claim' },
                        body: [['Claim ETH from', '\n', 'Everstake?']],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    '3,234 ETH',
                );
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    '0.000290278609719 ETH',
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Claim' },
                        body: [
                            ['Maximum fee'],
                            device.wrapText('0.000290278609719 ETH', { isAmount: true }),
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                blockbookMock.updateAccountState({
                    balance: '4468000000000000000000',
                    transactions: [ETH_UNSTAKE_CONFIRMED_TX, ETH_BASE_TX],
                    unconfirmedTxs: 0,
                    stakingPools: [
                        {
                            contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                            name: 'Everstake',
                            pendingBalance: '100000000000000000000',
                            pendingDepositedBalance: '200000000000000000000',
                            depositedBalance: '0',
                            withdrawTotalAmount: '0', // Decreases by 3234
                            claimableAmount: '0', // Decreases by 3234
                            restakedReward: '0',
                            autocompoundBalance: '0',
                        },
                    ],
                });
                await devicePrompt.sendButton.click();
                await stakingSection.verifyStakingToast({ type: 'claimed' });
                await expect(stakingSection.withdrawCard).toBeHidden();
                // The position page has no account balance: the account page shows it.
                await walletPage.openAccount({ symbol: ethSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.topPanelBalance).toHaveText('4,468');
            });
        },
    );
});
