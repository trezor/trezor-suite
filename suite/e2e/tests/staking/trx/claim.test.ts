import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    buildTrxClaimedAccountState,
    buildTrxRewardedAccountState,
    formatSunAsTrx,
    trxToSun,
} from '../../../fixtures/staking/trx-staking-accounts';
import { expect, test } from '../../../support/fixtures';
import { TRON_LUGANODES_ADDRESS } from '../../../support/mocks/tronEarnApiMock';
import { TRX_BEST_BLOCK, TRX_MOCKED_ACCOUNT } from '../../../support/mocks/trx-endpoints';

const trxSymbol = asNetworkSymbol('trx');

const STAKE_AMOUNT = '100';
const STAKE_AMOUNT_SUN = trxToSun(STAKE_AMOUNT);
// The cards of the staking position page show amounts in the compact balance format, with two
// decimals from 1 TRX up.
const STAKE_AMOUNT_ON_POSITION = '100.00 TRX';
const REWARD_AMOUNT = '1.5';
const REWARD_AMOUNT_SUN = trxToSun(REWARD_AMOUNT);
const REWARD_AMOUNT_FORMATTED = `${REWARD_AMOUNT} TRX`;
const REWARD_AMOUNT_ON_POSITION = '1.50 TRX';
const BALANCE_BEFORE_SUN = new BigNumber(TRX_MOCKED_ACCOUNT.balance)
    .minus(STAKE_AMOUNT_SUN)
    .toFixed();
const BALANCE_BEFORE_FORMATTED = formatSunAsTrx(BALANCE_BEFORE_SUN);
const BALANCE_AFTER_FORMATTED = formatSunAsTrx(
    new BigNumber(BALANCE_BEFORE_SUN).plus(REWARD_AMOUNT_SUN).toFixed(),
);
// Txids of the transactions already in the mocked history when the test starts.
const FREEZE_TXID = '0e47dc1def1a4c96e23e298ca2af8a1d6ab58747b6c830505d2d0a9505c832b0';
const VOTE_TXID = 'b4b7e9a522e5cc2d728fb003bd72abd07f316e1eecdb26c59b016776e4cb2c02';

const rewardedAccount = {
    stakeAmount: STAKE_AMOUNT,
    stakeAmountSun: STAKE_AMOUNT_SUN,
    freezeTxid: FREEZE_TXID,
    voteTxid: VOTE_TXID,
    representativeAddress: TRON_LUGANODES_ADDRESS,
    rewardAmountSun: REWARD_AMOUNT_SUN,
};

test.describe('Staking - Tron', { tag: ['@webOnly', '@T3W1', '@T3T1'] }, () => {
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
            tronEarnApiMock: _tronEarnApiMock,
        }) => {
            await onboardingPage.completeOnboarding();

            await test.step('Enable Tron with a voted account that has unclaimed rewards', async () => {
                await settingsPage.navigateTo('coins');
                await blockbookMock.start('trx');
                blockbookMock.updateAccountState(buildTrxRewardedAccountState(rewardedAccount));
                await settingsPage.changeNetworks({
                    enableNetworks: [
                        {
                            symbol: trxSymbol,
                            backend: { type: 'blockbook', url: blockbookMock.url },
                        },
                    ],
                });
            });
        },
    );

    test(
        'Claim Tron voting rewards',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can claim the voting rewards earned by staked TRX.',
                category: TestCategory.Staking,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({
            device,
            devicePrompt,
            walletPage,
            stakingSection,
            tronStakingSection,
            blockbookMock,
            tronEarnApiMock,
        }) => {
            await test.step('Verify the account balance before the claim', async () => {
                await walletPage.openAccount({ symbol: trxSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.topPanelBalanceWithSymbol).toHaveText(
                    BALANCE_BEFORE_FORMATTED,
                );
            });

            await test.step('Verify the staking position page with unclaimed rewards', async () => {
                await stakingSection.openStakingPosition({ symbol: trxSymbol });
                await expect(tronStakingSection.stakedAmount).toHaveText(STAKE_AMOUNT_ON_POSITION);
                await expect(tronStakingSection.rewardsCard).toContainTranslation(
                    'TR_EARN_STAKING_TRX_VOTING_REWARDS',
                );
                await expect(tronStakingSection.rewardsAmount).toHaveText(
                    REWARD_AMOUNT_ON_POSITION,
                );
                await expect(tronStakingSection.claimButton).toBeEnabled();
            });

            await test.step('Open the claim form', async () => {
                await tronStakingSection.claimButton.click();
                await expect(tronStakingSection.claimTitle).toHaveTranslation(
                    'TR_EARN_CLAIM_REWARDS',
                );
                await expect(tronStakingSection.claimAmount).toHaveText(REWARD_AMOUNT_FORMATTED);
                await tronStakingSection.claimContinueButton.click();
            });

            await test.step('Confirm the claim on device and broadcast', async () => {
                await devicePrompt.confirmOnDevicePromptIsShown();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Claim' },
                        body: [device.wrapText('Claim voting rewards?', { wrapByWords: true })],
                        actions: { right_button: 'Hold to confirm' },
                    },
                    T3T1: {
                        body: [['Claim voting rewards?']],
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                await expect(tronStakingSection.reviewClaimNote).toHaveTranslation(
                    'TR_EARN_STAKING_TRX_CLAIM_CONFIRM',
                );
                await devicePrompt.sendButton.click();
                await expect(tronStakingSection.pendingTransactionTitle).toHaveTranslation(
                    'TR_CONFIRMING_TX',
                );
                await expect(tronStakingSection.toastMessage('tx-claimed')).toHaveTranslation(
                    'TOAST_TX_EARN_PENDING',
                );
                await tronStakingSection.dismissToast('tx-claimed');
            });

            await test.step('Confirm the claim on chain and verify the summary', async () => {
                blockbookMock.updateAccountState(
                    buildTrxClaimedAccountState({
                        ...rewardedAccount,
                        claimTxid: blockbookMock.lastBroadcastTxid,
                        claimTime: Math.floor(Date.now() / 1000),
                    }),
                );
                await blockbookMock.sendNewBlockNotification({
                    height: TRX_BEST_BLOCK.height + 3,
                    hash: TRX_BEST_BLOCK.hash,
                });
                await expect(tronStakingSection.completeHeading).toHaveTranslation(
                    'TR_EARN_STAKING_TRX_CLAIM_COMPLETE',
                    { timeout: tronStakingSection.chainConfirmationTimeout },
                );
                await expect(tronStakingSection.completeDescription).toHaveTranslation(
                    'TR_EARN_STAKING_TRX_AMOUNT_ADDED_TO_BALANCE',
                );
                await expect(tronStakingSection.toastMessage('tx-claimed')).toHaveTranslation(
                    'TOAST_TX_EARN_CONFIRMED',
                );
                await tronStakingSection.dismissToast('tx-claimed');
                await expect(tronStakingSection.summaryClaimedAmount).toHaveText(
                    REWARD_AMOUNT_FORMATTED,
                );
            });

            await test.step('Verify the claimed staking position page', async () => {
                await tronStakingSection.backToOverviewButton.click();
                await expect(stakingSection.stakingPositionContent).toBeVisible();
                await expect(tronStakingSection.stakedAmount).toHaveText(STAKE_AMOUNT_ON_POSITION);
                const luganodes = tronEarnApiMock.representatives.find(
                    ({ address }) => address === TRON_LUGANODES_ADDRESS,
                );
                await expect(tronStakingSection.aprValue).toHaveTranslation('TR_EARN_APR_APPROX', {
                    values: { aprPercent: `${luganodes?.apr}` },
                });
                await expect(tronStakingSection.rewardsCard).toBeHidden();
                await expect(tronStakingSection.withdrawReadyCard).toBeHidden();
                await expect(tronStakingSection.unstakingCard).toBeHidden();
            });

            await test.step('Verify the account balance after the claim', async () => {
                await walletPage.openAccount({ symbol: trxSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.topPanelBalanceWithSymbol).toHaveText(
                    BALANCE_AFTER_FORMATTED,
                );
            });
        },
    );
});
