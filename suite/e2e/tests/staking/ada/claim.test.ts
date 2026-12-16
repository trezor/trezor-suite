import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { toADA } from '../../../support/common';
import { expect, test } from '../../../support/fixtures';
import { buildAdaHistory, buildAdaStakingTx } from '../../../support/mocks/ada-endpoints';

const adaSymbol = asNetworkSymbol('ada');

// mocked and expected values
const startingBalance = 88858306;
const startingBalanceFormatted = toADA(startingBalance);
const smallRewardFee = 171700; // mocked 44 lovelace/byte
const tooSmallRewardAmount = 56398; // lower than fee 171700
const tooSmallRewardAmountFormatted = toADA(tooSmallRewardAmount);
// The claim card shows a compact balance: five decimals below one ADA, two above, truncated.
const tooSmallRewardAmountCompact = /^0\.05639\sADA$/;
const bigRewardFee = 171837; // mocked 44 lovelace/byte
const bigRewardAmount = 2636772; // bigger than fee 171837
const bigRewardAmountFormatted = toADA(bigRewardAmount);
const bigRewardAmountCompact = /^2\.63\sADA$/;
const finalBalance = startingBalance + bigRewardAmount - bigRewardFee;
const finalBalanceFormatted = toADA(finalBalance);

test.describe('Staking - Cardano', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_academic' } });

    test.beforeEach(
        async ({
            onboardingPage,
            settingsPage,
            blockbookMock,
            earnStakingApiMock: _earnStakingApiMock,
        }) => {
            await onboardingPage.completeOnboarding();

            await test.step('Enable Cardano and set mocked backend', async () => {
                await settingsPage.navigateTo('coins');
                await blockbookMock.start('ada', 'blockfrost');
                // staked account with too small rewards for claiming
                blockbookMock.updateAccountState({
                    availableBalance: startingBalance.toString(),
                    balance: (startingBalance + tooSmallRewardAmount).toString(),
                    misc: {
                        staking: {
                            address: 'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
                            rewards: tooSmallRewardAmount.toString(),
                            isActive: true,
                            poolId: 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
                            drep: {
                                drep_id:
                                    'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3',
                                hex: '22ce179dfd95a1a136666945aee81a784b0d96541ffcbc6a3b4cfa71eb',
                                amount: startingBalance.toString(),
                                active: true,
                                active_epoch: 573,
                                has_script: false,
                                retired: false,
                                expired: false,
                                last_active_epoch: 601,
                            },
                        },
                    },
                });

                await settingsPage.changeNetworks({
                    enableNetworks: [
                        {
                            symbol: adaSymbol,
                            backend: { type: 'blockfrost', url: blockbookMock.url },
                        },
                    ],
                });
            });
        },
    );

    test(
        'Claim rewards from Cardano staking',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can claim stake rewards to his Cardano account.',
                category: TestCategory.Staking,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({
            page,
            device,
            devicePrompt,
            walletPage,
            feeSection,
            stakingSection,
            blockbookMock,
        }) => {
            const stakingAccountItemInLeftSection = walletPage.stakingBadge({
                symbol: adaSymbol,
                type: 'normal',
                atIndex: 0,
            });

            await test.step('Verify staked account with rewards', async () => {
                await page.clock.install();
                await expect(stakingAccountItemInLeftSection).toBeVisible();
                await walletPage.openAccount({ symbol: adaSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.discoveryWarning).toBeHidden();
                await expect(walletPage.topPanelBalanceWithSymbol).toHaveText(
                    startingBalanceFormatted,
                );
                await stakingSection.openStakingPosition({ symbol: adaSymbol });
                await expect(stakingSection.claimButton).toBeEnabled();
                await expect(stakingSection.unstakeButton).toBeEnabled();
                await expect(stakingSection.stakeButton).toBeHidden();
                await expect(stakingSection.claimAmount).toHaveText(tooSmallRewardAmountCompact);
                await expect(stakingSection.cardanoStakedFullBalanceText).toHaveTranslation(
                    'TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY',
                );
            });

            // Recurring bug: https://github.com/trezor/trezor-suite/issues/31983
            await test.step('Change delegation composes a fee for the new vote', async () => {
                await stakingSection.votingDelegationRow.click();
                await stakingSection.votingPreferenceOption('abstain').click();
                await expect(feeSection.maxFeeWithSymbol).toBeVisible();
                await expect(stakingSection.continueButton).toBeEnabled();
                await page.modalCloseButton.click();
            });

            await test.step('Verify warning on too small reward claim', async () => {
                await stakingSection.claimButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_CLAIM_REWARDS');
                await expect(stakingSection.claimWarningBanner).toHaveTranslation(
                    'TR_EARN_REWARDS_NETWORK_FEE_WARNING',
                );
                await expect(stakingSection.cardanoModalRewardAmount).toHaveText(
                    tooSmallRewardAmountFormatted,
                );
                await expect(feeSection.maxFeeWithSymbol).toHaveText(toADA(smallRewardFee));
                await page.modalCloseButton.click();
            });

            await test.step('Increase reward amount', async () => {
                // staked account with big enough rewards for claiming
                blockbookMock.updateAccountState({
                    availableBalance: startingBalance.toString(),
                    balance: (startingBalance + bigRewardAmount).toString(),
                    misc: {
                        staking: {
                            address: 'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
                            rewards: bigRewardAmount.toString(),
                            isActive: true,
                            poolId: 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
                            drep: {
                                drep_id:
                                    'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3',
                                hex: '22ce179dfd95a1a136666945aee81a784b0d96541ffcbc6a3b4cfa71eb',
                                amount: startingBalance.toString(),
                                active: true,
                                active_epoch: 573,
                                has_script: false,
                                retired: false,
                                expired: false,
                                last_active_epoch: 601,
                            },
                        },
                    },
                });
                await page.clock.fastForward(stakingSection.watchPeriod);
                // navigate away to Earn and back to refresh rewards
                await stakingSection.openStakingPosition({ symbol: adaSymbol });
                await expect(stakingSection.claimAmount).toHaveText(bigRewardAmountCompact);
            });

            await test.step('Initiate reward claim with big enough reward', async () => {
                await stakingSection.claimButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_CLAIM_REWARDS');
                await expect(stakingSection.claimWarningBanner).toBeHidden();
                await expect(stakingSection.cardanoModalRewardAmount).toHaveText(
                    bigRewardAmountFormatted,
                );
                await expect(feeSection.maxFeeWithSymbol).toHaveText(
                    toADA(bigRewardFee, { maxDecimals: 4 }),
                );
                await stakingSection.claimModalButton.click();
            });

            await test.step('Confirm claim on device', async () => {
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Confirm withdrawal for Reward', '\n', 'address'],
                            device.wrapText(
                                'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
                            ),
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        body: [
                            ['Confirm withdrawal for', '\n', 'Reward address'],
                            device.wrapText(
                                'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
                            ),
                        ],
                    },
                });

                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['For account #1'],
                            device.wrapText("m/1852'/1815'/0'/2/0"),
                            ['Amount'],
                            [bigRewardAmountFormatted],
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                });

                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Transaction fee'],
                            [toADA(bigRewardFee)],
                            ['Network'],
                            ['Mainnet'],
                            ['Valid since'],
                            ['n/a'],
                            ['TTL'],
                            [/\d{9}$/],
                        ],
                        actions: { right_button: 'Hold to confirm' },
                    },
                    T3T1: {
                        body: [
                            ['Transaction fee'],
                            [toADA(bigRewardFee)],
                            ['Network'],
                            ['Mainnet'],
                            ['Valid since'],
                            ['n/a'],
                        ],
                    },
                });

                // The staked account without rewards after claiming, before the backend indexed the
                // transaction.
                blockbookMock.updateAccountState({
                    availableBalance: finalBalance.toString(),
                    balance: finalBalance.toString(),
                    misc: {
                        staking: {
                            address: 'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
                            rewards: '0',
                            isActive: true,
                            poolId: 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
                            drep: {
                                drep_id:
                                    'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3',
                                hex: '22ce179dfd95a1a136666945aee81a784b0d96541ffcbc6a3b4cfa71eb',
                                amount: finalBalance.toString(),
                                active: true,
                                active_epoch: 573,
                                has_script: false,
                                retired: false,
                                expired: false,
                                last_active_epoch: 601,
                            },
                        },
                    },
                });
                await devicePrompt.waitForPromptAndConfirm();
                await stakingSection.verifyStakingToast({ type: 'claimed' });
            });

            await test.step('Wait for transaction confirmation', async () => {
                // Until the backend reports the transaction, the placeholder of the broadcast keeps
                // the position pending and its actions withheld. Reported any earlier, it would
                // replace the pending toast with the confirmed one.
                blockbookMock.updateAccountState(
                    buildAdaHistory(
                        buildAdaStakingTx({
                            kind: 'withdrawal',
                            inputAmount: startingBalance,
                            fee: bigRewardFee,
                            withdrawal: bigRewardAmount,
                        }),
                    ),
                );
                await stakingSection.waitForConfirmedTransaction();
            });

            await test.step('Verify claimed and staked account', async () => {
                // The claim card shows only while there are rewards to claim.
                await expect(stakingSection.claimCard).toBeHidden();
                // The rewards are the claim card's alone, so the info card lists no total.
                await expect(stakingSection.rewardsAmount).toBeHidden();
                await expect(stakingSection.stakeButton).toBeHidden();
                await expect(stakingAccountItemInLeftSection).toBeVisible();
                await expect(stakingSection.cardanoStakedFullBalanceText).toHaveTranslation(
                    'TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY',
                );
                // The staking position page has no account balance, so the account shows it.
                await walletPage.openAccount({ symbol: adaSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.topPanelBalanceWithSymbol).toHaveText(
                    finalBalanceFormatted,
                );
            });
        },
    );
});
