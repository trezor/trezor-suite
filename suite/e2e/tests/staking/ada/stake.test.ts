import { CARDANO_STAKING_REGISTRATION_DEPOSIT } from '@suite-common/wallet-constants';
import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { Model } from '@trezor/trezor-user-env-link';

import { toADA } from '../../../support/common';
import { expect, test } from '../../../support/fixtures';
import {
    ADA_MOCKED_ACCOUNT,
    buildAdaHistory,
    buildAdaStakingTx,
} from '../../../support/mocks/ada-endpoints';

const adaSymbol = asNetworkSymbol('ada');

// mocked and expected values
const startingBalance = Number(ADA_MOCKED_ACCOUNT.balance);
const startingBalanceFormatted = toADA(startingBalance);
const EXPECTED_CARDANO_POOL_ID = 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj';
// Mocked 44 lovelace/byte; the vote delegation certificate carries the predefined abstain
// DRep, which is 30 bytes smaller than a key-hash DRep.
const feeAmount = 176281;
const finalBalance =
    startingBalance - feeAmount - Number(CARDANO_STAKING_REGISTRATION_DEPOSIT) * 1_000_000;
const finalBalanceFormatted = toADA(finalBalance);

test.describe('Staking - Cardano', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_academic' } });

    test.beforeEach(async ({ onboardingPage, settingsPage, blockbookMock, earnStakingApiMock }) => {
        earnStakingApiMock.adaPools = [{ apy: 3.9, saturation: 50, id: EXPECTED_CARDANO_POOL_ID }];

        await onboardingPage.completeOnboarding();

        await test.step('Enable Cardano and set mocked backend', async () => {
            await settingsPage.navigateTo('coins');
            await blockbookMock.start('ada', 'blockfrost');

            await settingsPage.changeNetworks({
                enableNetworks: [
                    { symbol: adaSymbol, backend: { type: 'blockfrost', url: blockbookMock.url } },
                ],
            });
        });
    });

    test(
        'Stake Cardano',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can stake from his Cardano account.',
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
            earnNutshellModal,
            blockbookMock,
        }) => {
            const stakingAccountItemInLeftSection = walletPage.stakingBadge({
                symbol: adaSymbol,
                type: 'normal',
                atIndex: 0,
            });

            await test.step('Verify inactive staking account', async () => {
                await page.clock.install();
                await walletPage.openAccount({ symbol: adaSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.topPanelBalanceWithSymbol).toHaveText(
                    startingBalanceFormatted,
                );
                await expect(walletPage.discoveryWarning).toBeHidden();
                await expect(stakingAccountItemInLeftSection).toBeHidden();
                await stakingSection.openStakingPosition({ symbol: adaSymbol });
                // An account that has not staked yet is welcomed instead of shown an empty position.
                await expect(stakingSection.stakingEmptyCard).toBeVisible();
                await expect(stakingSection.balanceCard).toBeHidden();
                await expect(stakingSection.startStakingButton).toHaveTranslation(
                    'TR_EARN_STAKING_CARD_START_STAKING',
                );
            });

            await test.step('Initiate staking flow', async () => {
                await stakingSection.startStakingButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_IN_A_NUTSHELL');
                await expect(earnNutshellModal.modalContainer).toContainTranslation(
                    'TR_EARN_STAKING_ADA_YOUR_FUNDS_STAY_ACCESSIBLE',
                    {
                        values: { displaySymbol: 'ADA' },
                    },
                );

                await stakingSection.continueButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_STAKE_TOKEN', {
                    values: { displaySymbol: 'ADA' },
                });
                await stakingSection.everstakeAcknowledgeCheckbox.click();
                await stakingSection.confirmButton.click();
                await expect(stakingSection.cardanoDepositAmount).toHaveText(
                    `${CARDANO_STAKING_REGISTRATION_DEPOSIT} ADA`,
                );
                await expect(feeSection.maxFeeWithSymbol).toHaveText(
                    toADA(feeAmount, { maxDecimals: 4 }),
                );
            });

            await test.step('Confirm staking on device', async () => {
                await stakingSection.continueButton.click();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Confirm'],
                            ['Stake key', '\n', 'registration'],
                            ['For account #1'],
                            device.wrapText("m/1852'/1815'/0'/2/0"),
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                });

                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Confirm'],
                            ['Stake', '\n', 'delegation'],
                            ['For account #1'],
                            ["m/1852'/1815'/", '\n', "0'/2/0"],
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        body: [
                            ['Confirm'],
                            ['Stake delegation'],
                            ['For account #1'],
                            ["m/1852'/1815'/0'/2", '\n', '/0'],
                        ],
                    },
                });

                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [['To pool'], device.wrapText(EXPECTED_CARDANO_POOL_ID)],
                        actions: { right_button: 'Confirm' },
                    },
                });

                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Confirm'],
                            ['Vote', '\n', 'delegation'],
                            ['For account #1'],
                            ["m/1852'/1815'/", '\n', "0'/2/0"],
                            ['Delegating to'],
                            ['Always Abstain'],
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        body: [
                            ['Confirm'],
                            ['Vote delegation'],
                            ['For account #1'],
                            ["m/1852'/1815'/0'/2", '\n', '/0'],
                        ],
                    },
                });

                if (device.model === Model.T3T1) {
                    await devicePrompt.waitForPromptAndClick();
                }

                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Confirm'],
                            ['Vote', '\n', 'delegation'],
                            ['For account #1'],
                            ["m/1852'/1815'/", '\n', "0'/2/0"],
                            ['Delegating to'],
                            ['Always Abstain'],
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        body: [['Delegating to'], ['Always Abstain']],
                    },
                });

                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm transaction' },
                        body: [
                            ['Transaction fee'],
                            [toADA(feeAmount)],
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
                            [toADA(feeAmount)],
                            ['Network'],
                            ['Mainnet'],
                            ['Valid since'],
                            ['n/a'],
                        ],
                    },
                });

                // The staked account, before the backend indexed the transaction.
                blockbookMock.updateAccountState({
                    balance: finalBalance.toString(),
                    availableBalance: finalBalance.toString(),
                    misc: {
                        staking: {
                            address: 'stake1uytalm0k75njyj7v8z580ajs09v5v4lz6yp9akh8cgty43qunjqys',
                            rewards: '0',
                            isActive: true,
                            poolId: EXPECTED_CARDANO_POOL_ID,
                            drep: {
                                drep_id: 'drep1ectemlv45xsnvenfgkhwsxncfvxev4qllj7x5w6vlfc7kmd9zcs',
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
                await stakingSection.verifyStakingToast({ type: 'staked' });
            });

            await test.step('Wait for transaction confirmation', async () => {
                // Until the backend reports the transaction, the placeholder of the broadcast keeps
                // the position pending and its actions withheld. Reported any earlier, it would
                // replace the pending toast with the confirmed one.
                blockbookMock.updateAccountState(
                    buildAdaHistory(
                        buildAdaStakingTx({
                            kind: 'stake_registration',
                            inputAmount: startingBalance,
                            fee: feeAmount,
                            deposit: Number(CARDANO_STAKING_REGISTRATION_DEPOSIT) * 1_000_000,
                        }),
                    ),
                );
                await stakingSection.waitForConfirmedTransaction();
            });

            await test.step('Verify account is staked', async () => {
                await expect(stakingSection.stakeButton).toBeHidden();
                // The claim card shows only while there are rewards to claim.
                await expect(stakingSection.claimCard).toBeHidden();
                // The rewards are the claim card's alone, so the info card lists no total.
                await expect(stakingSection.rewardsAmount).toBeHidden();
                await expect(stakingAccountItemInLeftSection).toBeVisible();
                await expect(stakingSection.cardanoStakedFullBalanceText).toHaveTranslation(
                    'TR_EARN_STAKING_ADA_STAKED_IN_FULL_AUTOMATICALLY',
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
