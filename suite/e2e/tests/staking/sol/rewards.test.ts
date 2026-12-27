import { joinAmountWithSymbol } from '@suite-common/formatters';
import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    rewards,
    solStakingAccountDeactivating,
    solStakingAccountFirst,
    solStakingAccountSecond,
    totalReward,
} from '../../../fixtures/staking/sol-staking-accounts';
import { toCompactAmount } from '../../../support/common';
import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const solSymbol = asNetworkSymbol('sol');

// The staking position page shows compact amounts joined to their symbol by a non-breaking space.
const toSolAmount = (amount: string) => joinAmountWithSymbol(toCompactAmount(amount), 'SOL');

// Expected values based on our mocked responses
const firstStakedAmount = solStakingAccountFirst.stakeInSol;
const secondStakedAmount = solStakingAccountSecond.stakeInSol;
const stakedTotal = toSolAmount(
    (Number(firstStakedAmount) + Number(secondStakedAmount)).toFixed(9),
);
const unstakingTotal = toSolAmount(solStakingAccountDeactivating.stakeInSol);
const totalRewardsInSol = toSolAmount(
    (Number(totalReward.response.total) / 1_000_000_000).toFixed(9),
);
const activeEpoch = solStakingAccountDeactivating.deactivationEpoch;
// Rewards history before and after the reward for the previous epoch is published
const rewardsUntilTwoEpochsAgo = rewards.response.rewards.filter(
    reward => reward.epoch <= activeEpoch - 2,
);
const rewardsUntilPreviousEpoch = rewards.response.rewards.filter(
    reward => reward.epoch <= activeEpoch - 1,
);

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
            solanaStakingMock.setStakeAccounts([
                solStakingAccountFirst.payload,
                solStakingAccountSecond.payload,
                solStakingAccountDeactivating.payload,
            ]);
            await solanaStakingMock.setEpoch(activeEpoch);
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [
                    { symbol: solSymbol, backend: { type: 'solana', url: solanaStakingMock.url } },
                ],
            });

            // Rewards history has to be mocked before the account opens
            solanaStakingMock.setRewardsHistory(rewardsUntilTwoEpochsAgo);
            await solanaStakingMock.mockRewardsHistory();
            // Nothing earned yet; the test serves the real total once the rewards are reported, and
            // the later route takes precedence.
            await solanaStakingMock.mockTotalRewards('0');
        },
    );

    test(
        'display stake rewards on SOL staking account',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that a user see rewards on his Solana staking account and is warned only while the latest reward may be missing in rewards history.',
                category: TestCategory.Solana,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({ page, walletPage, stakingSection, solanaStakingMock }) => {
            await test.step('Check staking position page', async () => {
                await page.clock.install();
                await walletPage.openAccount({ symbol: solSymbol, type: 'normal', atIndex: 0 });
                await expect(
                    walletPage.stakingBadge({
                        symbol: solSymbol,
                    }),
                ).toBeVisible();

                await stakingSection.openStakingPosition({ symbol: solSymbol });
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: stakedTotal,
                        rewards: toSolAmount('0'),
                        unstaking: unstakingTotal,
                    },
                });
                await expect(stakingSection.unstakeButton).toBeEnabled();
                await expect(stakingSection.stakeButton).toBeEnabled();
            });

            await test.step('Mock total rewards and expire the rewards query cache', async () => {
                await solanaStakingMock.mockTotalRewards();
                await page.clock.fastForward(stakingSection.solanaEpochCachePeriod);
            });

            await test.step('Reopen staking position page to trigger rewards update', async () => {
                // The way back leads through the Earn dashboard, which unmounts the page first.
                await stakingSection.openStakingPosition({ symbol: solSymbol });
            });

            await test.step('Verify rewards are displayed correctly', async () => {
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: stakedTotal,
                        rewards: totalRewardsInSol,
                        unstaking: unstakingTotal,
                    },
                });
                // The reward for the previous epoch is not in rewards history yet
                await expect(stakingSection.rewardsWarningBanner).toHaveTranslation(
                    'TR_EARN_STAKING_SOL_REWARD_DELAY',
                );
                await stakingSection.rewardList.checkRewards(rewardsUntilTwoEpochsAgo);
            });

            await test.step('Publish the reward for the previous epoch in rewards history', async () => {
                solanaStakingMock.setRewardsHistory(rewardsUntilPreviousEpoch);
                await page.clock.fastForward(stakingSection.solanaEpochCachePeriod);
                // Rewards history is refetched only when the staking position page opens again, so we
                // leave it. The account row shows the Earn dashboard loaded, otherwise the way back
                // may not reopen the page.
                await stakingSection.earnMenuButton.click();
                await expect(stakingSection.earnAccountRow(solSymbol)).toBeVisible();
            });

            await test.step('Verify rewards warning is hidden', async () => {
                const rewardsRefetched = page.waitForResponse(rewards.url);
                await stakingSection.openStakingPosition({ symbol: solSymbol });
                await rewardsRefetched;
                await expect(stakingSection.rewardList.latestRewardEpoch).toHaveTranslation(
                    'TR_EARN_STAKING_SOL_REWARDS_BADGE',
                    { values: { count: activeEpoch - 1 } },
                );
                await expect(stakingSection.rewardsWarningBanner).toBeHidden();
            });
        },
    );
});
