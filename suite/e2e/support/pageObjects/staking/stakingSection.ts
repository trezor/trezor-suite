import { Locator, Page } from '@playwright/test';

import { type NetworkSymbol } from '@trezor/network-module-types';

import { RewardsList } from './rewardList';
import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

type VerifyStakingToastParams = {
    type: 'staked' | 'unstaked' | 'claimed' | 'voted';
};

type OpenStakingPositionParams = {
    symbol: NetworkSymbol;
    index?: number;
};

type ExpectStakingAmountsParams = {
    expected: {
        pending: string | 'hidden';
        staked: string | 'hidden';
        rewards: string | 'hidden';
        unstaking: string | 'hidden';
    };
    options?: { fastForward?: string; timeout?: number };
};

type ExpectStakedElsewhereParams = {
    amount: string;
};

/**
 * The phases of a stake on the pending card: its transaction confirming, the stake waiting in the
 * pool's entry queue or the warm-up, and earning, once the pending card is gone.
 */
type StakingPhase = 'pendingTransaction' | 'addingToPool' | 'receivingRewards';

const POSITION = '@earn/staking-position';

// The staking position page under Earn, with the staking modals and toasts it opens.
export class StakingSection {
    readonly rewardList: RewardsList;
    // Timers
    readonly watchPeriod = '01:00';
    readonly solanaEpochCachePeriod = '01:00:00';
    // Navigation
    readonly earnMenuButton: Locator;
    readonly earnAccountRow = (symbol: NetworkSymbol, index = 0) =>
        this.page.getByTestId(`@earn/dashboard/staking-account/${symbol}-${index}`);
    // Position page
    readonly stakingPositionContent: Locator;
    readonly stakingEmptyCard: Locator;
    readonly startStakingButton: Locator;
    readonly balanceCard: Locator;
    readonly stakedAmount: Locator;
    readonly stakedFiatAmount: Locator;
    readonly cardanoStakedFullBalanceText: Locator;
    readonly stakeButton: Locator;
    readonly buyButton: Locator;
    readonly unstakeButton: Locator;
    readonly earnMoreOffer: Locator;
    readonly stakedElsewhereBanner: Locator;
    readonly rewardsWarningBanner: Locator;
    readonly pendingCard: Locator;
    readonly pendingCardToggle: Locator;
    readonly pendingAmount: Locator;
    readonly pendingTransactionStep: Locator;
    readonly unstakingCard: Locator;
    readonly unstakingAmount: Locator;
    readonly withdrawCard: Locator;
    readonly withdrawAmount: Locator;
    readonly withdrawButton: Locator;
    readonly claimCard: Locator;
    readonly claimAmount: Locator;
    readonly claimButton: Locator;
    readonly infoRow = (key: string) => this.page.getByTestId(`@earn/position/info-row/${key}`);
    readonly infoRowValue = (key: string) =>
        this.page.getByTestId(`@earn/position/info-row/${key}/value`);
    readonly infoRowButton = (key: string) =>
        this.page.getByTestId(`@earn/position/info-row/${key}/button`);
    readonly rewardsAmount: Locator;
    readonly votingDelegationRow: Locator;
    readonly providerNotice: Locator;
    readonly changeProviderButton: Locator;
    readonly switchProviderOffer: Locator;
    readonly notEarningBanner: Locator;
    readonly notEarningBannerUpdateProviderButton: Locator;
    readonly instantBanner: Locator;
    readonly instantBannerHeader: Locator;
    readonly instantBannerParagraph: Locator;
    readonly instantBannerGotItButton: Locator;
    // Earn dashboard
    readonly earnDashboardUpdateProviderButton: Locator;
    // Global Cardano banner
    readonly cardanoOutdatedBannerParagraph: Locator;
    readonly cardanoOutdatedBannerUpdateProviderButton: Locator;
    // Staking modals and forms
    readonly availableBalanceWithSymbol: Locator;
    readonly cryptoInput: Locator;
    readonly cryptoInputFractionButtons: Locator;
    readonly fiatInput: Locator;
    readonly instantEthEstimate: Locator;
    readonly instantEthAmount: Locator;
    readonly modalUnstakeButton: Locator;
    readonly speedUpButton: Locator;
    readonly pendingTransactionText: Locator;
    readonly continueButton: Locator;
    readonly confirmButton: Locator;
    readonly acknowledgeCheckbox: Locator;
    readonly everstakeAcknowledgeCheckbox: Locator;
    readonly confirmAndStakeButton: Locator;
    readonly claimModalAmount: Locator;
    readonly claimModalButton: Locator;
    readonly fractionButton = (amount: '10%' | '25%' | '50%' | 'Max') =>
        this.page.getByRole('button', { name: amount });
    readonly cryptoInputBottomText: Locator;
    readonly switchInputs: Locator;
    readonly withdrawalWarning: Locator;
    readonly fiatTicker: Locator;
    readonly cryptoTicker: Locator;
    readonly stakedToast: Locator;
    readonly stakedToastMessage: Locator;
    readonly unstakedToast: Locator;
    readonly unstakedToastMessage: Locator;
    readonly claimedToast: Locator;
    readonly claimedToastMessage: Locator;
    readonly votedToastMessage: Locator;
    readonly cardanoDepositAmount: Locator;
    readonly stakeModalAmount: Locator;
    readonly stakeModalNewProvider: Locator;
    readonly stakeModalFundsBanner: Locator;
    readonly stakeModalInfoCardHeadings: Locator;
    readonly stakeModalInfoRowContents: Locator;
    readonly stakeModalInfoRowSubheadings: Locator;
    readonly votingPreferenceHeading: Locator;
    readonly votingPreferenceOptionLabels: Locator;
    readonly votingPreferenceOption = (optionType: 'abstain' | 'everstake' | 'another_drep') =>
        this.page.getByTestId(`@staking/voting-preference/option/${optionType}`);
    readonly cardanoModalRewardAmount: Locator;
    readonly claimWarningBanner: Locator;

    constructor(private readonly page: Page) {
        this.rewardList = new RewardsList(page);
        this.earnMenuButton = this.page.getByTestId('@suite/menu/suite-earn');

        this.stakingPositionContent = this.page.getByTestId(`${POSITION}/content`);
        this.stakingEmptyCard = this.page.getByTestId('@wallet/staking/empty-card');
        this.startStakingButton = this.page.getByTestId(
            '@wallet/staking/empty-card/start-staking-button',
        );
        this.balanceCard = this.page.getByTestId(`${POSITION}/balance`);
        this.stakedAmount = this.page.getByTestId(`${POSITION}/balance/crypto-amount`);
        this.stakedFiatAmount = this.page.getByTestId(`${POSITION}/balance/fiat-amount`);
        this.cardanoStakedFullBalanceText = this.page.getByTestId(`${POSITION}/balance/note`);
        this.stakeButton = this.page.getByTestId(`${POSITION}/stake-button`);
        this.buyButton = this.page.getByTestId(`${POSITION}/buy-button`);
        this.unstakeButton = this.page.getByTestId(`${POSITION}/unstake-button`);
        this.earnMoreOffer = this.page.getByTestId(`${POSITION}/earn-more`);
        this.stakedElsewhereBanner = this.page.getByTestId(`${POSITION}/staked-elsewhere-banner`);
        this.rewardsWarningBanner = this.page.getByTestId('@wallet/staking/rewards-warning');
        this.pendingCard = this.page.getByTestId(`${POSITION}/pending-card`);
        this.pendingCardToggle = this.page.getByTestId(`${POSITION}/pending-card/toggle`);
        this.pendingAmount = this.page.getByTestId(`${POSITION}/pending-card/amount/crypto`);
        this.pendingTransactionStep = this.page.getByTestId(
            `${POSITION}/pending-card/transaction-step`,
        );
        this.unstakingCard = this.page.getByTestId(`${POSITION}/unstaking-card`);
        this.unstakingAmount = this.page.getByTestId(`${POSITION}/unstaking-card/amount/crypto`);
        this.withdrawCard = this.page.getByTestId(`${POSITION}/withdraw-card`);
        this.withdrawAmount = this.page.getByTestId(`${POSITION}/withdraw-card/amount/crypto`);
        this.withdrawButton = this.page.getByTestId(`${POSITION}/withdraw-card/button`);
        this.claimCard = this.page.getByTestId(`${POSITION}/claim-card`);
        this.claimAmount = this.page.getByTestId(`${POSITION}/claim-card/amount/crypto`);
        this.claimButton = this.page.getByTestId(`${POSITION}/claim-card/button`);
        this.rewardsAmount = this.page.getByTestId(`${POSITION}/total-rewards/crypto`);
        this.votingDelegationRow = this.infoRow('voting-delegation');
        this.providerNotice = this.page.getByTestId(`${POSITION}/provider-notice`);
        this.changeProviderButton = this.page.getByTestId(`${POSITION}/change-provider-button`);
        this.switchProviderOffer = this.page.getByTestId(`${POSITION}/switch-provider-offer`);
        this.notEarningBanner = this.page.getByTestId('@wallet/cardano-not-earning-banner');
        this.notEarningBannerUpdateProviderButton = this.page.getByTestId(
            '@wallet/cardano-not-earning-banner/update-provider-button',
        );
        this.instantBanner = this.page.getByTestId('@staking/instant-stake-banner');
        this.instantBannerHeader = this.page.getByTestId('@staking/instant-stake-banner/header');
        this.instantBannerParagraph = this.page.getByTestId(
            '@staking/instant-stake-banner/paragraph',
        );
        this.instantBannerGotItButton = this.page.getByTestId(
            '@staking/instant-stake-banner/got-it-button',
        );

        this.earnDashboardUpdateProviderButton = this.page.getByTestId(
            '@earn/dashboard/update-provider-button',
        );
        this.cardanoOutdatedBannerParagraph = this.page.getByTestId(
            '@staking/cardano-outdated-banner/paragraph',
        );
        this.cardanoOutdatedBannerUpdateProviderButton = this.page.getByTestId(
            '@staking/cardano-outdated-banner/update-provider-button',
        );

        this.availableBalanceWithSymbol = this.page.getByTestId(
            '@staking/available-balance-with-symbol',
        );
        this.cryptoInput = this.page.getByTestId('@staking/form/crypto-input');
        this.cryptoInputFractionButtons = this.page.getByTestId('@staking/form/fraction-buttons');
        this.fiatInput = this.page.getByTestId('@staking/form/fiat-input');
        this.instantEthEstimate = this.page.getByTestId('@modal/staking/instant-eth-estimate');
        this.instantEthAmount = this.page.getByTestId('@modal/staking/instant-eth-amount');
        this.modalUnstakeButton = this.page.getByTestId('@modal/staking/unstake-button');
        this.speedUpButton = this.page.getByTestId('@transaction-item/bump-fee-button');
        this.pendingTransactionText = this.page.getByTestId('@transaction-group/pending/count');
        this.continueButton = this.page.getByTestId('@modal/staking/continue-button');
        this.confirmButton = this.page.getByTestId('@modal/staking/confirm-button');
        this.acknowledgeCheckbox = this.page.getByTestId('@staking/acknowledge-checkbox');
        this.everstakeAcknowledgeCheckbox = this.page.getByTestId(
            '@staking/provider-acknowledge-checkbox',
        );
        this.confirmAndStakeButton = this.page.getByTestId(
            '@modal/staking/confirm-and-stake-button',
        );
        this.claimModalAmount = this.page.getByTestId('@staking/claim-modal/amount-with-symbol');
        this.claimModalButton = this.page.getByTestId('@staking/claim-modal/continue-button');
        this.cryptoInputBottomText = this.page.getByTestId(
            '@staking/form/crypto-input/bottom-text',
        );
        this.switchInputs = this.page.getByTestId('@staking/form/switch-inputs');
        this.withdrawalWarning = this.page.getByTestId('@staking/form/withdrawal-warning');
        this.fiatTicker = this.page.getByTestId('@staking/form/fiat-input/input-addon');
        this.cryptoTicker = this.page.getByTestId('@staking/form/crypto-input/input-addon');
        this.stakedToast = this.page.getByTestId('@toast/tx-staked');
        this.stakedToastMessage = this.page.getByTestId('@toast/tx-staked/message');
        this.unstakedToast = this.page.getByTestId('@toast/tx-unstaked');
        this.unstakedToastMessage = this.page.getByTestId('@toast/tx-unstaked/message');
        this.claimedToast = this.page.getByTestId('@toast/tx-claimed');
        this.claimedToastMessage = this.page.getByTestId('@toast/tx-claimed/message');
        this.votedToastMessage = this.page.getByTestId('@toast/tx-voted/message');
        this.cardanoDepositAmount = this.page.getByTestId(
            '@modal/staking/registration-deposit-amount-with-symbol',
        );
        this.stakeModalAmount = this.page.getByTestId('@modal/staking/stake-amount');
        this.stakeModalNewProvider = this.page.getByTestId('@modal/staking/new-provider');
        this.stakeModalFundsBanner = this.page.getByTestId('@modal/staking/funds-banner');
        this.stakeModalInfoCardHeadings = this.page.getByTestId('@modal/staking/info-card-heading');
        this.stakeModalInfoRowContents = this.page.modal.getByTestId('@earn/info-row/content');
        this.stakeModalInfoRowSubheadings = this.page.modal.getByTestId(
            '@earn/info-row/subheading',
        );
        this.votingPreferenceHeading = this.page.getByTestId('@staking/voting-preference/heading');
        this.votingPreferenceOptionLabels = this.page.getByTestId(
            '@staking/voting-preference/option-label',
        );
        this.cardanoModalRewardAmount = this.page.getByTestId(
            '@modal/claim/rewards-amount-with-symbol',
        );
        this.claimWarningBanner = this.page.getByTestId('@modal/claim/fee-warning-banner');
    }

    // Opens the staking position from the account's row on the Earn dashboard. The click lands on
    // the row's account label, clear of its buttons.
    @step()
    async openStakingPosition({ symbol, index = 0 }: OpenStakingPositionParams) {
        await this.earnMenuButton.click();
        await this.earnAccountRow(symbol, index).click({ position: { x: 24, y: 24 } });
        await expect(this.stakingPositionContent).toBeVisible();
    }

    @step()
    async verifyStakingToast({ type }: VerifyStakingToastParams) {
        const toasts = {
            staked: {
                messageLocator: this.stakedToastMessage,
                translationKey: 'TOAST_TX_STAKE_PENDING',
            },
            unstaked: {
                messageLocator: this.unstakedToastMessage,
                translationKey: 'TOAST_TX_UNSTAKE_PENDING',
            },
            claimed: {
                messageLocator: this.claimedToastMessage,
                translationKey: 'TOAST_TX_CLAIM_PENDING',
            },
            voted: {
                messageLocator: this.votedToastMessage,
                translationKey: 'TOAST_TX_VOTE_PENDING',
            },
        } as const;

        await expect(toasts[type].messageLocator).toHaveTranslation(toasts[type].translationKey);
    }

    // The account sync arms its next timer only once it finished, so a single fast forward right
    // after a broadcast can find no timer to fire. A pending transaction withholds the unstake.
    @step()
    async waitForConfirmedTransaction() {
        await expect(async () => {
            await this.page.clock.fastForward(this.watchPeriod);
            await expect(this.unstakeButton).toBeEnabled({ timeout: 1_000 });
        }).toPass({ timeout: 15_000 });
    }

    @step()
    async expectStakedElsewhere({ amount }: ExpectStakedElsewhereParams) {
        await expect(this.stakedElsewhereBanner).toContainTranslation(
            'TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TITLE',
        );
        await expect(this.stakedElsewhereBanner).toContainText(amount);
    }

    // The pending card shows the steps of a stake while it confirms and waits in the entry queue
    // or warms up; it is gone once the stake earns.
    @step()
    async expectStakingPhase(phase: StakingPhase) {
        if (phase === 'receivingRewards') {
            await expect(this.pendingCard).toBeHidden();

            return;
        }

        await expect(this.pendingCard).toBeVisible();

        if (!(await this.pendingTransactionStep.isVisible())) {
            await this.pendingCardToggle.click();
        }

        await expect(this.pendingTransactionStep).toHaveTranslation(
            phase === 'pendingTransaction' ? 'TR_TX_CONFIRMING' : 'TR_TX_CONFIRMED',
        );
    }

    @step()
    async expectStakingAmounts({ expected, options }: ExpectStakingAmountsParams) {
        await expect(async () => {
            if (options?.fastForward) {
                await this.page.clock.fastForward(options.fastForward);
            }

            const getStatus = async (locator: Locator) => {
                if ((await locator.count()) === 0) return 'hidden';
                try {
                    return await locator.innerText({ timeout: 100 });
                } catch (error) {
                    // Unmounted mid-read -> 'hidden'; any other error must surface.
                    if ((await locator.count()) === 0) return 'hidden';
                    throw error;
                }
            };

            const [pending, staked, rewards, unstaking] = await Promise.all([
                getStatus(this.pendingAmount),
                getStatus(this.stakedAmount),
                getStatus(this.rewardsAmount),
                getStatus(this.unstakingAmount),
            ]);

            expect(
                { pending, staked, rewards, unstaking },
                'expected the staking position to show correct values',
            ).toEqual(expected);
        }).toPass({ timeout: options?.timeout ?? 15_000 });
    }
}
