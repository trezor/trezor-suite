import { joinAmountWithSymbol } from '@suite-common/formatters';
import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import solSimulateClaimTransaction from '../../../fixtures/staking/sol-simulate-claim-transaction.json';
import solSimulateUnstakeTransaction from '../../../fixtures/staking/sol-simulate-unstake-transaction.json';
import {
    solStakingAccountDeactivating,
    solStakingAccountFirst,
} from '../../../fixtures/staking/sol-staking-accounts';
import { toCompactAmount } from '../../../support/common';
import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const solSymbol = asNetworkSymbol('sol');

// The staking position page shows compact amounts joined to their symbol by a non-breaking space.
const toSolAmount = (amount: string) => joinAmountWithSymbol(toCompactAmount(amount), 'SOL');

// Expected values based on our mocked responses
const stakedAmount = solStakingAccountFirst.stakeInSol;
const stakedAmountFormatted = `${stakedAmount} SOL`;
const unstakingAmount = solStakingAccountDeactivating.stakeInSol;
const unstakingAmountFormatted = `${unstakingAmount} SOL`;
const unstakingAndRentFormatted = `${solStakingAccountDeactivating.stakeAndRentInSol} SOL`;
const zeroOnPage = toSolAmount('0');

test.describe('sol staking', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(
        async ({
            onboardingPage,
            settingsPage,
            solanaStakingMock,
            earnStakingApiMock: _earnStakingApiMock,
        }) => {
            await solanaStakingMock.setupStakedAccount();
            solanaStakingMock.setSimulatedTransaction(solSimulateUnstakeTransaction);
            // The account has earned nothing yet, which the staking API tells as a zero total.
            await solanaStakingMock.mockTotalRewards('0');
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [
                    {
                        symbol: solSymbol,
                        backend: { type: 'solana', url: solanaStakingMock.url },
                    },
                ],
            });
        },
    );

    test(
        'unstake and claim on SOL account',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can unstake and claim to his Solana account.',
                category: TestCategory.Solana,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({ page, device, walletPage, stakingSection, devicePrompt, solanaStakingMock }) => {
            await test.step('Check staking position page', async () => {
                await page.clock.install();
                await walletPage.openAccount({ symbol: solSymbol, type: 'normal', atIndex: 0 });
                await stakingSection.openStakingPosition({ symbol: solSymbol });
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: toSolAmount(stakedAmount),
                        rewards: zeroOnPage,
                        unstaking: 'hidden',
                    },
                });
                await expect(stakingSection.withdrawCard).toBeHidden();
            });

            await test.step('Open unstaking form', async () => {
                await stakingSection.unstakeButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_UNSTAKE_TOKEN', {
                    values: { displaySymbol: 'SOL' },
                });
                await expect(stakingSection.availableBalanceWithSymbol).toHaveText(
                    stakedAmountFormatted,
                );
                await expect(stakingSection.cryptoInput).toHaveValue(stakedAmount);
            });

            await test.step('Initiate unstaking and confirm on device', async () => {
                await stakingSection.modalUnstakeButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_UNSTAKE_TOKEN', {
                    values: { displaySymbol: 'SOL' },
                });
                await expect(devicePrompt.outputValueOf('data')).toHaveTranslation(
                    'TR_EARN_STAKING_SOL_UNSTAKE_FROM_STAKE_ACCOUNT',
                    { values: { displaySymbol: 'SOL' } },
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Unstake' },
                        body: [['Unstake SOL from', '\n', 'stake account?']],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        body: [['Unstake SOL from stake', '\n', 'account?']],
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('total')).toHaveText(
                    stakedAmountFormatted,
                );
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    solanaStakingMock.unstakeFeeFormatted,
                );

                const feeWrapped = device.wrapText(solanaStakingMock.unstakeFeeFormatted, {
                    wrapByWords: true,
                });
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Unstake' },
                        body: [['Transaction fee'], feeWrapped],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
            });

            await test.step('Send Unstake and verify on staking position page', async () => {
                solanaStakingMock.confirmTransaction();
                await devicePrompt.sendButton.click();
                await stakingSection.verifyStakingToast({ type: 'unstaked' });
                await solanaStakingMock.setupUnstakingAccount();
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: zeroOnPage,
                        rewards: zeroOnPage,
                        unstaking: toSolAmount(unstakingAmount),
                    },
                    options: { fastForward: stakingSection.solanaEpochCachePeriod },
                });
                await expect(stakingSection.unstakeButton).toBeDisabled();
                await expect(stakingSection.stakeButton).toBeEnabled();
            });

            solanaStakingMock.setSimulatedTransaction(solSimulateClaimTransaction);

            await test.step('Wait few epochs for claim to be available', async () => {
                await solanaStakingMock.advanceEpoch();
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: zeroOnPage,
                        rewards: zeroOnPage,
                        unstaking: 'hidden',
                    },
                    options: { fastForward: stakingSection.solanaEpochCachePeriod },
                });
                await expect(stakingSection.unstakeButton).toBeDisabled();
                await expect(stakingSection.stakeButton).toBeEnabled();
                await expect(stakingSection.withdrawCard).toBeVisible();
                await expect(stakingSection.withdrawAmount).toHaveText(
                    toSolAmount(unstakingAmount),
                );
                await expect(stakingSection.withdrawButton).toHaveTranslation(
                    'TR_EARN_STAKING_CLAIM',
                );
                await stakingSection.withdrawButton.click();
            });

            await test.step('Finish claiming', async () => {
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_CLAIM_TOKEN', {
                    values: { displaySymbol: 'SOL' },
                });
                await expect(stakingSection.claimModalAmount).toHaveText(unstakingAmountFormatted);
                await stakingSection.claimModalButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_CLAIM_TOKEN', {
                    values: { displaySymbol: 'SOL' },
                });
                await expect(devicePrompt.outputValueOf('data')).toHaveTranslation(
                    'TR_EARN_STAKING_SOL_CLAIM_FROM_STAKE_ACCOUNT',
                    { values: { displaySymbol: 'SOL' } },
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Claim' },
                        body: [['Claim SOL from', '\n', 'stake account?']],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        body: [['Claim SOL from stake', '\n', 'account?']],
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('total')).toHaveText(
                    unstakingAndRentFormatted,
                );
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    solanaStakingMock.claimFeeFormatted,
                );

                const feeWrapped = device.wrapText(solanaStakingMock.claimFeeFormatted, {
                    wrapByWords: true,
                });
                const amountWrapped = device.wrapText(unstakingAndRentFormatted, {
                    wrapByWords: true,
                });
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Claim' },
                        body: [['Amount'], amountWrapped, ['Transaction fee'], feeWrapped],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                solanaStakingMock.setStakeAccounts([]);
                await devicePrompt.sendButton.click();
                await stakingSection.verifyStakingToast({ type: 'claimed' });
            });

            await test.step('Verify staking position page is back to initial state', async () => {
                await solanaStakingMock.advanceEpoch();
                // Without a position the page welcomes a new stake in place of the position cards.
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: 'hidden',
                        rewards: 'hidden',
                        unstaking: 'hidden',
                    },
                    options: { fastForward: stakingSection.solanaEpochCachePeriod },
                });
                await expect(stakingSection.stakingEmptyCard).toBeVisible();
                await expect(stakingSection.withdrawCard).toBeHidden();
                await expect(stakingSection.startStakingButton).toHaveTranslation(
                    'TR_EARN_STAKING_CARD_START_STAKING',
                );
            });
        },
    );
});
