import { joinAmountWithSymbol } from '@suite-common/formatters';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import {
    solStakingAccountExternal,
    solStakingAccountFirst,
} from '../../../fixtures/staking/sol-staking-accounts';
import { toCompactAmount } from '../../../support/common';
import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const solSymbol = asNetworkSymbol('sol');

// The staking position page shows compact amounts joined to their symbol by a non-breaking space.
const toSolAmount = (amount: string) => joinAmountWithSymbol(toCompactAmount(amount), 'SOL');

const externalStakedAmount = toSolAmount(solStakingAccountExternal.stakeInSol);
const everstakeStakedAmount = toSolAmount(solStakingAccountFirst.stakeInSol);

test.describe('sol staking', { tag: ['@T3W1', '@T3T1', '@optional'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(async ({ solanaStakingMock, earnStakingApiMock: _earnStakingApiMock }) => {
        await solanaStakingMock.setEpoch(solStakingAccountExternal.activationEpoch + 1);
        // The account has earned nothing with Everstake, which the staking API tells as a zero total.
        await solanaStakingMock.mockTotalRewards('0');
    });

    test(
        'display stake made outside of Trezor Suite on SOL account',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that a Solana stake delegated to a validator other than Everstake is shown as staking outside of Trezor Suite, while the Everstake staking stays empty.',
                category: TestCategory.Solana,
                priority: TestPriority.Medium,
                stream: TestStream.Earn,
            }),
        },
        async ({ onboardingPage, settingsPage, walletPage, stakingSection, solanaStakingMock }) => {
            solanaStakingMock.setStakeAccounts([solStakingAccountExternal.payload]);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [
                    { symbol: solSymbol, backend: { type: 'solana', url: solanaStakingMock.url } },
                ],
            });

            await test.step('Open staking position page', async () => {
                await walletPage.openAccount({ symbol: solSymbol, type: 'normal', atIndex: 0 });
                await stakingSection.openStakingPosition({ symbol: solSymbol });
            });

            await test.step('Verify external stake is shown next to empty staking', async () => {
                await stakingSection.expectStakedElsewhere({ amount: externalStakedAmount });
                await expect(stakingSection.stakedElsewhereCard).toBeVisible();
                await expect(stakingSection.balanceCard).toBeHidden();
                await expect(stakingSection.stakeButton).toBeEnabled();
                await expect(stakingSection.stakeButton).toHaveTranslation('TR_STAKE_STAKE');
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: 'hidden',
                        rewards: 'hidden',
                        unstaking: 'hidden',
                    },
                });
                await expect(stakingSection.unstakeButton).toBeHidden();
            });
        },
    );

    test(
        'display stake made outside of Trezor Suite on SOL account with Everstake stake',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that a Solana stake delegated to a validator other than Everstake is shown separately and is not counted in the Everstake staking position page.',
                category: TestCategory.Solana,
                priority: TestPriority.Medium,
                stream: TestStream.Earn,
            }),
        },
        async ({ onboardingPage, settingsPage, walletPage, stakingSection, solanaStakingMock }) => {
            solanaStakingMock.setStakeAccounts([
                solStakingAccountFirst.payload,
                solStakingAccountExternal.payload,
            ]);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [
                    { symbol: solSymbol, backend: { type: 'solana', url: solanaStakingMock.url } },
                ],
            });

            await test.step('Open staking position page', async () => {
                await walletPage.openAccount({ symbol: solSymbol, type: 'normal', atIndex: 0 });
                await stakingSection.openStakingPosition({ symbol: solSymbol });
            });

            await test.step('Verify external stake is shown apart from Everstake stake', async () => {
                await stakingSection.expectStakedElsewhere({ amount: externalStakedAmount });
                await expect(stakingSection.stakedElsewhereCard).toBeHidden();
                await expect(stakingSection.balanceCard).toBeVisible();
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: 'hidden',
                        staked: everstakeStakedAmount,
                        rewards: toSolAmount('0'),
                        unstaking: 'hidden',
                    },
                });
                await expect(stakingSection.stakeButton).toHaveTranslation(
                    'TR_EARN_STAKING_DETAIL_STAKE_MORE',
                );
                await expect(stakingSection.stakeButton).toBeEnabled();
                await expect(stakingSection.unstakeButton).toBeEnabled();
            });
        },
    );
});
