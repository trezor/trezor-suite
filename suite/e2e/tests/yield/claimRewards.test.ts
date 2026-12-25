import { events } from '@suite-common/analytics';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import {
    YIELD_MERKL_CLAIM_REWARD,
    YIELD_MERKL_SMALL_CLAIM_REWARD,
    YIELD_NEW_BLOCK,
    YIELD_VAULTS,
} from '../../support/mocks/yieldMock';
import { confirmMorphoClaim, usdcPosition } from '../../support/mocks/yieldSettlement';
import { createTestAnnotation } from '../../support/reporters/annotations';

const CLAIM_REWARD_TOKEN = YIELD_MERKL_CLAIM_REWARD.token.symbol;
const CLAIM_REWARD_AMOUNT = `${YIELD_MERKL_CLAIM_REWARD.claimableUnits} ${CLAIM_REWARD_TOKEN}`;
const SMALL_CLAIM_REWARD_AMOUNT = `${YIELD_MERKL_SMALL_CLAIM_REWARD.claimableUnits} ${CLAIM_REWARD_TOKEN}`;
const CLAIM_REWARD_FIAT_AMOUNT = '≈ $2.50';
const CLAIM_MAX_FEE = '0.00010840280031 ETH';

const CLAIM_TXID = '0x5555555555555555555555555555555555555555555555555555555555555555';

const NAVIGATE_DASHBOARD_TO_MODAL = {
    action: 'continue',
    from: 'earn-dashboard',
    to: 'claim-select-account-modal',
};
const NAVIGATE_MODAL_TO_FORM = {
    action: 'continue',
    from: 'claim-select-account-modal',
    to: 'claim-form',
    networkSymbol: 'eth',
};

const EARN_ENTRY_FROM_CLAIM = { from: 'earn-yield-claim' };

const CLAIM_CONTEXT = { action: 'continue', networkSymbol: 'eth' };
const AVAILABLE_STAKING_NETWORKS = ['eth', 'sol', 'ada', 'trx'];
const DASHBOARD_CONTEXT = {
    hasYieldPosition: 'true',
    hasStakingPosition: 'true',
    hasClaimBanner: 'true',
    availableVaultCount: String(Object.keys(YIELD_VAULTS).length),
    availableStakingCount: String(AVAILABLE_STAKING_NETWORKS.length),
    hasShowMore: 'false',
};

test.describe('stablecoin yield claim', { tag: ['@webOnly', '@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(
        async ({ analytics, onboardingPage, settingsPage, blockbookMock, yieldMock }) => {
            await analytics.interceptAnalytics();
            await onboardingPage.completeOnboarding();
            await blockbookMock.start('eth');
            blockbookMock.setBroadcastTxid(CLAIM_TXID);
            blockbookMock.updateAccountState(usdcPosition);
            await yieldMock.start();
            await yieldMock.mockMerklRewards(YIELD_MERKL_SMALL_CLAIM_REWARD);
            await settingsPage.changeNetworks({
                enableNetworks: [
                    {
                        symbol: asNetworkSymbol('eth'),
                        backend: { type: 'blockbook', url: blockbookMock.url },
                    },
                ],
            });
        },
    );

    test(
        'User can claim yield rewards',
        { annotation: createTestAnnotation({ stream: TestStream.Earn }) },
        async ({
            analytics,
            page,
            walletPage,
            yieldSection,
            yieldFlowSection,
            txSimulationModal,
            devicePrompt,
            device,
            blockbookMock,
            yieldMock,
        }) => {
            const ethAccount = { symbol: 'eth', accountType: 'normal', index: 0 };
            const earnEntryEvents = analytics.trackEvents(events.yieldEarnEntryEvent.name);
            const dashboardReadyEvents = analytics.trackEvents(events.earnDashboardReadyEvent.name);
            const navigateEvents = analytics.trackEvents(events.yieldNavigateEvent.name);
            const interactionEvents = analytics.trackEvents(events.yieldInteractionEvent.name);
            const claimEvents = analytics.trackEvents(events.yieldClaimEvent.name);

            await test.step('Claim page warns when the network fee exceeds the rewards', async () => {
                await yieldSection.earnMenuButton.click();
                await earnEntryEvents.expectNext({ from: 'settings-coins' });
                await dashboardReadyEvents.expectNext(DASHBOARD_CONTEXT);
                await yieldSection.claimRewardsButton.click();
                await navigateEvents.expectNext(NAVIGATE_DASHBOARD_TO_MODAL);
                await yieldSection.claimAccountButton(ethAccount).click();
                await navigateEvents.expectNext(NAVIGATE_MODAL_TO_FORM);

                await expect(yieldFlowSection.claimRewardAmount(CLAIM_REWARD_TOKEN)).toHaveText(
                    SMALL_CLAIM_REWARD_AMOUNT,
                );
                await expect(yieldFlowSection.claimFeeWarning).toHaveTranslation(
                    'TR_EARN_REWARDS_NETWORK_FEE_WARNING',
                );
            });

            await test.step('Rewards grow above the network fee', async () => {
                yieldMock.updateMerklReward(YIELD_MERKL_CLAIM_REWARD);
                // Let the rewards query go stale so the dashboard refetches on mount.
                await page.clock.install();
                await page.clock.fastForward('01:01');
            });

            await test.step('Dashboard shows the claim rewards banner', async () => {
                await yieldSection.earnMenuButton.click();
                await navigateEvents.expectNext({
                    action: 'cancel',
                    from: 'claim-form',
                    to: 'earn-dashboard',
                    networkSymbol: 'eth',
                });
                await earnEntryEvents.expectNext(EARN_ENTRY_FROM_CLAIM);
                await dashboardReadyEvents.expectNext(DASHBOARD_CONTEXT);

                await expect(yieldSection.claimRewardsAmount).toHaveText(CLAIM_REWARD_FIAT_AMOUNT);
                await yieldSection.claimRewardsButton.click();
                await navigateEvents.expectNext(NAVIGATE_DASHBOARD_TO_MODAL);
            });

            await test.step('Select the account with claimable rewards', async () => {
                await expect(yieldSection.claimSelectAccountHeading).toHaveTranslation(
                    'TR_EARN_YIELD_CLAIM_MODAL_TITLE',
                );
                await expect(yieldSection.claimAccountRewardAmounts(ethAccount)).toHaveText(
                    CLAIM_REWARD_AMOUNT,
                );
                await expect(yieldSection.claimAccountFiatAmount(ethAccount)).toHaveText('$2.50');
                await yieldSection.claimAccountButton(ethAccount).click();
                await navigateEvents.expectNext(NAVIGATE_MODAL_TO_FORM);
            });

            await test.step('Claim page lists the claimable rewards', async () => {
                await expect(yieldFlowSection.claimHeading).toHaveTranslation(
                    'TR_EARN_YIELD_CLAIM_REWARDS',
                );
                await expect(yieldFlowSection.claimRewardAmount(CLAIM_REWARD_TOKEN)).toHaveText(
                    CLAIM_REWARD_AMOUNT,
                );
                await expect(yieldFlowSection.claimRewardFiatAmount(CLAIM_REWARD_TOKEN)).toHaveText(
                    CLAIM_REWARD_FIAT_AMOUNT,
                );
                await expect(yieldFlowSection.claimFeeWarning).toBeHidden();
            });

            await test.step('Claim the rewards', async () => {
                await yieldMock.mockMorphoClaim();
                await expect(yieldFlowSection.claimButton).toBeEnabled();
                await yieldFlowSection.claimButton.click();
                await claimEvents.expectNext({
                    ...CLAIM_CONTEXT,
                    type: 'claim',
                    deviceStatus: 'connected',
                    rewardCount: '1',
                });

                await expect(txSimulationModal.receivedAsset(0)).toHaveText(
                    `Receiving ${CLAIM_REWARD_AMOUNT}`,
                );
                await expect(txSimulationModal.receivedAssetFiat(0)).toHaveText('+$2.50');
                await expect(txSimulationModal.maxFeeAmount).toHaveText('0.000108403 ETH');
                await expect(txSimulationModal.maxFeeFiat).toHaveText('≈ $0.00');
                await txSimulationModal.confirmButton.click();
                await claimEvents.expectNext({
                    ...CLAIM_CONTEXT,
                    type: 'tx-simulation-modal',
                    rewardCount: '1',
                });

                await devicePrompt.confirmOnDevicePromptIsShown();

                const ethAccountName = await walletPage
                    .accountLabel({ symbol: asNetworkSymbol('eth'), type: 'normal', atIndex: 0 })
                    .innerText();
                await expect(devicePrompt.header.accountLabel).toHaveText(ethAccountName);

                await expect(devicePrompt.outputValueOf('data')).toHaveText('Merkl.xyz');
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Rewards claim' },
                        body: [['Claim rewards from', '\n', 'Merkl.xyz']],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(
                    yieldFlowSection.claimReviewRewardToken(YIELD_MERKL_CLAIM_REWARD.token.address),
                ).toHaveText(CLAIM_REWARD_TOKEN);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Rewards claim' },
                        body: [['Reward tokens'], [CLAIM_REWARD_TOKEN]],
                        actions: { right_button: 'Continue' },
                    },
                });
                await device.pressYes();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    CLAIM_MAX_FEE,
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Rewards claim' },
                        body: [['Maximum fee'], device.wrapText(CLAIM_MAX_FEE, { isAmount: true })],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();

                await devicePrompt.sendButton.click();

                await expect(yieldFlowSection.claimedToast).toBeVisible();
                await expect(yieldFlowSection.claimedToastMessage).toHaveTranslation(
                    'TOAST_TX_YIELD_CLAIM_PENDING',
                );

                await yieldFlowSection.pendingTransactionId.click();
                await interactionEvents.expectNext({
                    networkSymbol: 'eth',
                    element: 'pending-tx-open',
                    value: 'claim',
                });
                await expect(yieldFlowSection.transactionDetailTxid).toHaveText(CLAIM_TXID);
                await page.modalCloseButton.click();

                confirmMorphoClaim(blockbookMock, CLAIM_TXID);
                await blockbookMock.sendNewBlockNotification(YIELD_NEW_BLOCK);

                await expect(yieldFlowSection.flowCompleteHeading).toHaveTranslation(
                    'TR_EARN_YIELD_CLAIM_COMPLETE',
                );
                await expect(yieldFlowSection.flowCompleteStatus).toHaveTranslation(
                    'TR_EARN_YIELD_COMPLETED',
                );
                await expect(
                    yieldFlowSection.flowCompleteRewardAmount(CLAIM_REWARD_TOKEN),
                ).toHaveText(CLAIM_REWARD_AMOUNT);
                await expect(
                    yieldFlowSection.flowCompleteRewardFiatAmount(CLAIM_REWARD_TOKEN),
                ).toHaveText(CLAIM_REWARD_FIAT_AMOUNT);
                await claimEvents.expectNext({
                    ...CLAIM_CONTEXT,
                    type: 'success',
                    durationMs: expect.stringMatching(/^\d+$/),
                });
            });

            await test.step('Dashboard no longer offers rewards to claim', async () => {
                await page.clock.fastForward('01:01');
                await yieldFlowSection.backToOverviewButton.click();
                await navigateEvents.expectNext({
                    action: 'continue',
                    from: 'claim-form',
                    to: 'earn-dashboard',
                    networkSymbol: 'eth',
                });
                await earnEntryEvents.expectNext(EARN_ENTRY_FROM_CLAIM);
                await dashboardReadyEvents.expectNext(DASHBOARD_CONTEXT);

                await expect(yieldSection.yieldTitle).toHaveTranslation('TR_EARN_DEFI_YIELD');
                await expect(yieldSection.claimRewardsAmount).toHaveText('$0.00');
                await expect(yieldSection.claimRewardsButton).toBeDisabled();
            });
        },
    );
});
