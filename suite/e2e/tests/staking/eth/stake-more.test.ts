import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import ETH_BASE_TX from '../../../fixtures/staking/eth-base-tx.json';
import ETH_STAKE_CONFIRMED_TX from '../../../fixtures/staking/eth-stake-confirmed-tx.json';
import ETH_STAKE_PENDING_TX from '../../../fixtures/staking/eth-stake-pending-tx.json';
import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

test.describe('ETH staking', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(async ({ onboardingPage, settingsPage, blockbookMock, earnStakingApiMock }) => {
        earnStakingApiMock.ethValidatorsQueue = { activationTime: 0, addingDelay: 60 * 60 * 24 };

        await onboardingPage.completeOnboarding();
        await settingsPage.navigateTo('coins');
        await blockbookMock.start('eth');

        await settingsPage.changeNetworks({
            enableNetworks: [
                {
                    symbol: asNetworkSymbol('eth'),
                    backend: { type: 'blockbook', url: blockbookMock.url },
                },
            ],
        });

        blockbookMock.updateAccountState({
            stakingPools: [
                {
                    contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                    name: 'Everstake',
                    pendingBalance: '0', //sets to zero
                    pendingDepositedBalance: '0', //sets to zero
                    depositedBalance: '3000000000000000000000',
                    withdrawTotalAmount: '0',
                    claimableAmount: '0',
                    restakedReward: '234000000000000000000',
                    autocompoundBalance: '3234000000000000000000',
                },
            ],
        });
    });

    test(
        'stake on ETH account',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can stake more from his Ethereum account.',
                category: TestCategory.ETH,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({ page, device, walletPage, stakingSection, devicePrompt, blockbookMock }) => {
            await test.step('Check staking position page', async () => {
                await page.clock.install();
                await walletPage.openAccount({
                    symbol: asNetworkSymbol('eth'),
                    type: 'normal',
                    atIndex: 0,
                });
                await stakingSection.openStakingPosition({ symbol: asNetworkSymbol('eth') });
                // The amounts join their symbol with a non-breaking space.
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: '3,234.00\u00A0ETH',
                        rewards: '234.00\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
            });

            await test.step('Open and fill staking form', async () => {
                await expect(stakingSection.stakeButton).toHaveTranslation(
                    'TR_EARN_STAKING_STAKE_MORE',
                );
                await stakingSection.stakeButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_IN_A_NUTSHELL');
                await stakingSection.continueButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_STAKE_TOKEN', {
                    values: { displaySymbol: 'ETH' },
                });
                await stakingSection.everstakeAcknowledgeCheckbox.click();
                await stakingSection.confirmButton.click();
                await expect(stakingSection.availableBalanceWithSymbol).toHaveText('1,234 ETH');
                await stakingSection.cryptoInput.fill('0.100204158497493752');
            });

            await test.step('Initiate staking and confirm on device', async () => {
                await stakingSection.continueButton.click();
                await stakingSection.acknowledgeCheckbox.click();
                await stakingSection.confirmAndStakeButton.click();

                await expect(devicePrompt.outputValueOf('data')).toHaveTranslation(
                    'TR_EARN_STAKING_ON_EVERSTAKE',
                    { values: { displaySymbol: 'ETH' } },
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Stake' },
                        body: [['Stake ETH on', '\n', 'Everstake?']],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    '0.100204158497493752 ETH',
                );
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    '0.000290278609719 ETH',
                );

                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Stake' },
                        body: [
                            ['Amount'],
                            device.wrapText('0.100204158497493752 ETH', { isAmount: true }),
                            ['Maximum fee'],
                            device.wrapText('0.000290278609719 ETH', { isAmount: true }),
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
            });

            await test.step('Stake', async () => {
                blockbookMock.updateAccountState({
                    balance: '1233899795841502506248', // lowered by staked amount
                    transactions: [ETH_STAKE_PENDING_TX, ETH_BASE_TX],
                    unconfirmedTxs: 1,
                    txs: 2,
                    nonTokenTxs: 2,
                    stakingPools: [
                        {
                            contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                            name: 'Everstake',
                            pendingBalance: '100204158497493752', // increased by staked amount
                            pendingDepositedBalance: '0',
                            depositedBalance: '3000000000000000000000',
                            withdrawTotalAmount: '0',
                            claimableAmount: '0',
                            restakedReward: '234000000000000000000',
                            autocompoundBalance: '3234000000000000000000',
                        },
                    ],
                    nonce: '2',
                });
                await devicePrompt.sendButton.click();
                await stakingSection.verifyStakingToast({ type: 'staked' });
            });

            await test.step('Verify pending transaction', async () => {
                await expect(stakingSection.pendingTransactionText).toBeVisible();
                await stakingSection.expectStakingPhase('pendingTransaction');
                await expect(stakingSection.speedUpButton).toBeEnabled();
                // The pending stake is not in the staked balance until it activates.
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: '0.1002\u00A0ETH',
                        staked: '3,234.00\u00A0ETH',
                        rewards: '234.00\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
            });

            await test.step('Wait for transaction confirmation', async () => {
                // Only 0.05 ETH moves from the pool to the withdrawal treasury immediately.
                const { ethereumSpecific } = ETH_STAKE_CONFIRMED_TX;
                const partialFill = {
                    ...ETH_STAKE_CONFIRMED_TX,
                    ethereumSpecific: {
                        ...ethereumSpecific,
                        internalTransfers: ethereumSpecific.internalTransfers.map(transfer =>
                            transfer.value === ETH_STAKE_CONFIRMED_TX.value
                                ? { ...transfer, value: '50000000000000000' }
                                : transfer,
                        ),
                    },
                };
                blockbookMock.updateAccountState({
                    transactions: [partialFill, ETH_BASE_TX],
                    unconfirmedTxs: 0,
                    stakingPools: [
                        {
                            contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                            name: 'Everstake',
                            pendingBalance: '0', // lowered by confirmation
                            pendingDepositedBalance: '50204158497493752',
                            depositedBalance: '3000050000000000000000',
                            withdrawTotalAmount: '0',
                            claimableAmount: '0',
                            restakedReward: '234000000000000000000',
                            autocompoundBalance: '3234050000000000000000',
                        },
                    ],
                });
                await page.clock.fastForward(stakingSection.watchPeriod);
                await stakingSection.expectStakingPhase('addingToPool');
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: '0.0502\u00A0ETH',
                        staked: '3,234.05\u00A0ETH',
                        rewards: '234.00\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
                await expect(stakingSection.pendingTransactionText).toBeHidden();
                await expect(stakingSection.speedUpButton).toBeHidden();
            });

            await test.step('Show a one-day wait only for the remaining stake', async () => {
                await expect(stakingSection.instantBannerHeader).toHaveTranslation(
                    'TR_EARN_STAKING_ETH_AMOUNT_STAKED_INSTANTLY',
                    {
                        values: { amount: '0.05', displaySymbol: 'ETH' },
                    },
                );
                await expect(stakingSection.instantBannerParagraph).toHaveTranslation(
                    'TR_EARN_STAKING_ETH_INSTANTLY_STAKED',
                    { values: { amount: '0.05', displaySymbol: 'ETH', days: 1 } },
                );
                await stakingSection.instantBannerGotItButton.click();
                await expect(stakingSection.instantBanner).toBeHidden();
            });

            await test.step('Wait for staking activation', async () => {
                blockbookMock.updateAccountState({
                    stakingPools: [
                        {
                            contract: '0x624087DD1904ab122A32878Ce9e933C7071F53B9',
                            name: 'Everstake',
                            pendingBalance: '0',
                            pendingDepositedBalance: '0', // lowered by activation
                            depositedBalance: '3000100204158497493752', // increased by activation
                            withdrawTotalAmount: '0',
                            claimableAmount: '0',
                            restakedReward: '234000000000000000000',
                            autocompoundBalance: '3234100204158497493752', // deposited plus restaked
                        },
                    ],
                });
                await page.clock.fastForward(stakingSection.watchPeriod);
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: '3,234.10\u00A0ETH',
                        rewards: '234.00\u00A0ETH',
                        unstaking: 'hidden',
                    },
                });
                await stakingSection.expectStakingPhase('receivingRewards');
            });
        },
    );
});
