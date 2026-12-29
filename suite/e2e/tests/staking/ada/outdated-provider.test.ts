import { messages } from '@suite/intl';
import {
    CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
    CARDANO_ACTIVATION_PERIOD_MIN_DAYS,
} from '@suite-common/wallet-constants';
import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../../support/fixtures';
import { ADA_MOCKED_ACCOUNT } from '../../../support/mocks/ada-endpoints';

const adaSymbol = asNetworkSymbol('ada');
// EVE7 pool
const everstakePoolId = 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj';
const everstakePoolApy = 3.9;
// Retired FiveBinaries pool
const fiveBinariesPoolId = 'pool1nhhsh9yhlrvj9e3nce0zpx0xm2xlt6tx7gqakhr6hjc8wy84sat';
const updateProviderFeeFormatted = '0.1748 ADA';

test.describe(
    'Staking - Cardano outdated provider',
    { tag: ['@T3W1', '@T3T1', '@webOnly'] },
    () => {
        test.use({ deviceSetup: { mnemonic: 'mnemonic_academic' } });

        test.beforeEach(
            async ({ onboardingPage, settingsPage, blockbookMock, earnStakingApiMock }) => {
                earnStakingApiMock.adaPools = [
                    { apy: everstakePoolApy, saturation: 50, id: everstakePoolId },
                ];

                await onboardingPage.completeOnboarding();

                await test.step('Enable Cardano with account staked to a FiveBinaries pool', async () => {
                    await settingsPage.navigateTo('coins');
                    await blockbookMock.start('ada', 'blockfrost');
                    blockbookMock.updateAccountState({
                        misc: {
                            staking: {
                                ...ADA_MOCKED_ACCOUNT.misc.staking,
                                isActive: true,
                                poolId: fiveBinariesPoolId,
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
            'User staked with FiveBinaries is warned to update provider',
            {
                annotation: createTestAnnotation({
                    testCase:
                        'Verifies that a Cardano account delegated to a FiveBinaries pool shows the outdated provider warnings.',
                    category: TestCategory.Staking,
                    priority: TestPriority.Medium,
                    stream: TestStream.Earn,
                }),
            },
            async ({ page, walletPage, stakingSection, earnNutshellModal, feeSection }) => {
                await test.step('Verify global outdated staking banner', async () => {
                    await expect(stakingSection.cardanoOutdatedBannerParagraph).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_OUTDATED',
                        { values: { apy: everstakePoolApy } },
                    );
                    await expect(
                        stakingSection.cardanoOutdatedBannerUpdateProviderButton,
                    ).toHaveTranslation('TR_EARN_STAKING_ADA_UPDATE_PROVIDER');
                });

                await test.step('Verify outdated staking warning in account menu', async () => {
                    await expect(
                        walletPage.stakingBadge({ symbol: adaSymbol }),
                    ).toHaveAccessibleName(messages.TR_EARN_NO_REWARDS.defaultMessage);
                });

                await test.step('Account overview notice opens the staking position page', async () => {
                    await walletPage.openAccount({ symbol: adaSymbol });
                    await expect(stakingSection.notEarningBanner).toContainTranslation(
                        'TR_EARN_STAKING_ADA_NOT_EARNING_TITLE',
                    );
                    await expect(stakingSection.notEarningBanner).toContainTranslation(
                        'TR_EARN_STAKING_ADA_OUTDATED_PROVIDER_TEXT',
                    );
                    await stakingSection.notEarningBannerUpdateProviderButton.click();
                    await expect(stakingSection.stakingPositionContent).toBeVisible();
                });

                await test.step('Verify outdated provider notice on staking position page', async () => {
                    await expect(stakingSection.balanceCard).toBeVisible();
                    await expect(stakingSection.providerNotice).toContainTranslation(
                        'TR_EARN_STAKING_ADA_NOT_EARNING_TITLE',
                    );
                    await expect(stakingSection.providerNotice).toContainTranslation(
                        'TR_EARN_STAKING_ADA_OUTDATED_PROVIDER_TEXT',
                    );
                    await expect(stakingSection.changeProviderButton).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_CHANGE_PROVIDER',
                    );
                    await expect(stakingSection.stakeButton).toBeHidden();
                    await expect(stakingSection.switchProviderOffer).toContainTranslation(
                        'TR_EARN_STAKING_ADA_SWITCH_PROVIDER_TO_START_EARNING',
                    );
                });

                await test.step('Change provider button opens update provider modal', async () => {
                    await stakingSection.changeProviderButton.click();
                    await expect(earnNutshellModal.heading).toHaveTranslation(
                        'TR_EARN_STAKING_IN_A_NUTSHELL',
                    );
                    await expect(earnNutshellModal.updateProviderHeading).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_PROVIDER_UPDATE',
                    );
                    await earnNutshellModal.continueButton.click();
                });

                await test.step('Consent to stake with Everstake', async () => {
                    await expect(page.modalHeader).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_UPDATE_PROVIDER',
                    );
                    await expect(stakingSection.everstakeAcknowledgeCheckbox).toHaveTranslation(
                        'TR_EARN_STAKING_CONSENT_TO_STAKING_WITH_PROVIDER',
                        { values: { providerName: 'Everstake' } },
                    );
                    await stakingSection.everstakeAcknowledgeCheckbox.click();
                    await stakingSection.confirmButton.click();
                });

                await test.step('Verify update provider stake modal', async () => {
                    await expect(page.modalHeader).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_UPDATE_PROVIDER',
                    );
                    await expect(stakingSection.stakeModalAmount).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_FULL_BALANCE',
                    );
                    await expect(stakingSection.stakeModalNewProvider).toHaveText('Everstake');
                    await expect(stakingSection.stakeModalFundsBanner).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_REWARDS_REMAIN_INTACT',
                    );
                    await expect(stakingSection.votingPreferenceHeading).toHaveTranslation(
                        'TR_EARN_STAKING_ADA_WHO_VOTES_WITH_YOUR_FUNDS',
                        { values: { displaySymbol: 'ADA' } },
                    );
                    await expect(stakingSection.votingPreferenceOptionLabels).toHaveTranslation([
                        'TR_EARN_STAKING_ADA_VOTE_ABSTAIN',
                        'TR_EARN_STAKING_ADA_VOTE_LET_EVERSTAKE_VOTE',
                        'TR_EARN_STAKING_ADA_VOTE_CHOOSE_OWN_DREP',
                    ]);
                    await expect(stakingSection.stakeModalInfoCardHeadings).toHaveTranslation([
                        'TR_EARN_STAKING_ONCE_YOU_CONFIRM',
                        'TR_EARN_STAKING_ESTIMATED_GAINS',
                    ]);
                    await expect(stakingSection.stakeModalInfoRowContents).toHaveTranslation(
                        ['TR_NETWORK_FEE', 'TR_EARN_APPROXIMATE_DAYS_RANGE', 'TR_EARN_APY_APPROX'],
                        {
                            values: {
                                minDays: CARDANO_ACTIVATION_PERIOD_MIN_DAYS,
                                maxDays: CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
                                apyPercent: everstakePoolApy,
                            },
                        },
                    );
                    await expect(stakingSection.stakeModalInfoRowSubheadings).toHaveTranslation([
                        'TR_EARN_TIME_TO_START_EARNING',
                        'TR_EARN_STAKING_REWARDS_ARE_RESTAKED',
                    ]);
                    await expect(feeSection.maxFeeWithSymbol).toHaveText(
                        updateProviderFeeFormatted,
                    );
                    await expect(stakingSection.continueButton).toBeEnabled();
                    await page.modalCloseButton.click();
                    await expect(page.modal).toBeHidden();
                });

                await test.step('Banner button navigates to Earn', async () => {
                    await stakingSection.cardanoOutdatedBannerUpdateProviderButton.click();
                    await expect(
                        stakingSection.earnDashboardUpdateProviderButton,
                    ).toHaveTranslation('TR_EARN_STAKING_ADA_UPDATE_PROVIDER');
                });

                await test.step('Earn button navigates to the staking position page', async () => {
                    await stakingSection.earnDashboardUpdateProviderButton.click();
                    await expect(stakingSection.stakingPositionContent).toBeVisible();
                    await expect(stakingSection.providerNotice).toContainTranslation(
                        'TR_EARN_STAKING_ADA_NOT_EARNING_TITLE',
                    );
                });
            },
        );
    },
);
