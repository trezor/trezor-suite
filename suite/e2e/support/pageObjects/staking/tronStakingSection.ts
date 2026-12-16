import { type Locator, type Page } from '@playwright/test';

import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

// The Tron cards of the staking position page under Earn.
const POSITION = '@earn/staking-position';

type TronStakingToastType =
    'tx-staked' | 'tx-unstaked' | 'tx-withdrawn' | 'tx-claimed' | 'tx-voted';

export class TronStakingSection {
    // The flow advances only after the app re-fetches the account and sees the broadcast
    // transaction confirmed; the account poll runs every few seconds.
    readonly chainConfirmationTimeout = 15_000;

    // stake flow
    readonly howItWorksButton: Locator;
    readonly stakeTitle: Locator;
    readonly freezeStep: Locator;
    readonly freezeAmountInput: Locator;
    readonly freezeCurrencySwitch: Locator;
    readonly freezeMaxButton: Locator;
    readonly freezeAvailableBalance: Locator;
    readonly freezeResourceOption = (resource: 'bandwidth' | 'energy') =>
        this.page.getByTestId(`@staking/tron-freeze/resource-select/${resource}`);
    readonly freezeReserveLeftBanner: Locator;
    readonly freezeReserveRecommendedBanner: Locator;
    readonly freezeAmountError: Locator;
    readonly freezeContinueButton: Locator;
    readonly pendingTransactionTitle: Locator;

    // unstake flow
    readonly unstakeTitle: Locator;
    readonly unstakeResourceOption = (resource: 'bandwidth' | 'energy') =>
        this.page.getByTestId(`@staking/tron-unstake/resource-select/${resource}`);
    readonly unstakeAmountInput: Locator;
    readonly unstakeMaxButton: Locator;
    readonly unstakeStakedBalanceAmount: Locator;
    readonly unstakeAmountError: Locator;
    readonly unstakeResourceReduction: Locator;
    readonly unstakeResourceChange: Locator;
    readonly unstakeContinueButton: Locator;

    // withdraw flow
    readonly withdrawTitle: Locator;
    readonly withdrawAmount: Locator;
    readonly withdrawContinueButton: Locator;
    readonly reviewWithdrawNote: Locator;

    // claim flow
    readonly claimTitle: Locator;
    readonly claimAmount: Locator;
    readonly claimContinueButton: Locator;
    readonly reviewClaimNote: Locator;

    // vote step
    readonly voteTitle: Locator;
    readonly remainingVotes: Locator;
    readonly selectRepresentativesButton: Locator;
    readonly changeRepresentativesButton: Locator;
    readonly allocationRow = (address: string) =>
        this.page.getByTestId(`@staking/tron-vote/allocation-row/${address}`);
    readonly allocationRowName = (address: string) =>
        this.allocationRow(address).getByTestId('@staking/tron-representative/name');
    readonly allocationRowVotes = (address: string) =>
        this.allocationRow(address).getByTestId('@staking/tron-vote/allocation-row-votes');
    readonly allocationRowVotesButton = (address: string) =>
        this.allocationRow(address).getByTestId('@staking/tron-vote/allocation-row-votes-button');
    readonly allocationRowApr = (address: string) =>
        this.allocationRow(address).getByTestId('@staking/tron-vote/allocation-row-apr');
    readonly votesToAllocateBanner: Locator;
    readonly voteContinueButton: Locator;

    // select representatives modal
    readonly selectRepresentativesModal: Locator;
    readonly representativeRow = (address: string) =>
        this.selectRepresentativesModal.getByTestId(
            `@staking/tron-select-representatives/row/${address}`,
        );
    readonly representativeCheckbox = (address: string) =>
        this.representativeRow(address).getByTestId(
            '@staking/tron-select-representatives/checkbox',
        );
    // The checked state lives on the hidden input inside the checkbox label.
    readonly representativeCheckboxInput = (address: string) =>
        this.representativeCheckbox(address).locator('input');
    readonly representativeName = (address: string) =>
        this.representativeRow(address).getByTestId('@staking/tron-representative/name');
    readonly representativeAddress = (address: string) =>
        this.representativeRow(address).getByTestId('@staking/tron-representative/address');
    readonly representativeApr = (address: string) =>
        this.representativeRow(address).getByTestId('@staking/tron-select-representatives/apr');
    readonly selectRepresentativesHeading: Locator;
    readonly selectRepresentativesDescription: Locator;
    readonly selectRepresentativesConfirmButton: Locator;

    // reassign votes modal
    readonly reassignVotesModal: Locator;
    readonly reassignVotesHeading: Locator;
    readonly reassignVotesRemainingVotes: Locator;
    readonly reassignVotesInput = (address: string) =>
        this.reassignVotesModal
            .getByTestId(`@staking/tron-reassign-votes/row/${address}`)
            .getByTestId('@staking/tron-reassign-votes/votes-input');
    readonly reassignVotesExceedBanner: Locator;
    readonly reassignVotesConfirmButton: Locator;

    // stake consent modal
    readonly stakeConsentModal: Locator;
    readonly stakeConsentHeading: Locator;
    readonly stakeConsentDescription: Locator;
    readonly stakeConsentCheckbox: Locator;
    readonly stakeConsentConfirmButton: Locator;

    // vote consent modal
    readonly voteConsentModal: Locator;
    readonly voteConsentHeading: Locator;
    readonly voteConsentCheckbox: Locator;
    readonly voteConsentConfirmButton: Locator;

    // transaction review modal outputs specific to tron
    readonly reviewResource: Locator;
    readonly reviewVoteAddress: Locator;
    readonly reviewVoteCount: Locator;
    // A vote for several representatives has one review output per representative, in the order
    // of the allocation table.
    readonly reviewOutput = (index: number) =>
        this.page.getByTestId(`@modal/transaction-review/output-${index}`);
    readonly reviewOutputVoteAddress = (index: number) =>
        this.reviewOutput(index)
            .getByTestId('@modal/output-address')
            .getByTestId('@modal/output-value');
    readonly reviewOutputVoteCount = (index: number) =>
        this.reviewOutput(index)
            .getByTestId('@modal/output-votes')
            .getByTestId('@modal/output-value');

    // complete screen
    readonly completeHeading: Locator;
    readonly completeDescription: Locator;
    readonly summaryCard: Locator;
    readonly summaryEarnedResource: Locator;
    readonly summarySuppliedAmount: Locator;
    readonly summaryUnstakedAmount: Locator;
    readonly summaryWithdrawnAmount: Locator;
    readonly summaryClaimedAmount: Locator;
    readonly summaryResourceReduction: Locator;
    readonly summaryVoteAllocations: Locator;
    readonly summaryVoteAllocationRow = (address: string) =>
        this.summaryVoteAllocations.getByTestId(`@staking/tron-vote/allocation-row/${address}`);
    readonly summaryVoteAllocationRowName = (address: string) =>
        this.summaryVoteAllocationRow(address).getByTestId('@staking/tron-representative/name');
    readonly summaryVoteAllocationRowVotes = (address: string) =>
        this.summaryVoteAllocationRow(address).getByTestId(
            '@staking/tron-vote/allocation-row-votes',
        );
    readonly backToOverviewButton: Locator;

    // toasts
    // A dismissed toast stays in the DOM hidden for a while, so only visible toasts are matched.
    readonly toast = (type: TronStakingToastType) =>
        this.page.getByTestId(`@toast/${type}`).filter({ visible: true });
    readonly toastMessage = (type: TronStakingToastType) =>
        this.toast(type).getByTestId(`@toast/${type}/message`);
    readonly toastCloseButton = (type: TronStakingToastType) =>
        this.toast(type).getByTestId(`@toast/${type}/close`);

    // staking position page
    readonly balanceCard: Locator;
    readonly stakedAmount: Locator;
    readonly aprRow: Locator;
    readonly aprValue: Locator;
    readonly stakeButton: Locator;
    readonly unstakeButton: Locator;
    readonly unassignedVotesBanner: Locator;
    readonly voteButton: Locator;
    readonly representativesRow: Locator;
    readonly resourcesCard: Locator;
    readonly unstakingCard: Locator;
    readonly unstakingToggle: Locator;
    readonly unstakingAmount: Locator;
    readonly unstakingRow = (index: number) =>
        this.unstakingCard.getByTestId(`${POSITION}/tron-unstaking-card/row-${index}`);
    readonly unstakingRowAmount = (index: number) =>
        this.unstakingRow(index).getByTestId(
            `${POSITION}/tron-unstaking-card/row-${index}/amount/crypto`,
        );
    readonly unstakingRowTimeLeft = (index: number) =>
        this.unstakingRow(index).getByTestId(
            `${POSITION}/tron-unstaking-card/row-${index}/time-left`,
        );
    readonly withdrawReadyCard: Locator;
    readonly withdrawReadyAmount: Locator;
    readonly withdrawReadyButton: Locator;
    readonly rewardsCard: Locator;
    readonly rewardsAmount: Locator;
    readonly claimButton: Locator;
    readonly resourceValue = (resource: 'bandwidth' | 'energy') =>
        this.page.getByTestId(`${POSITION}/tron-resources-card/${resource}`);

    readonly resourceModal: Locator;
    readonly resourceTotal: Locator;
    readonly resourceAvailable: Locator;
    readonly delegatedAmount: Locator;

    // vote allocation modal opened from the dashboard
    readonly voteAllocationModal: Locator;
    readonly voteAllocationAssignedVotes: Locator;
    readonly voteAllocationRow = (address: string) =>
        this.voteAllocationModal.getByTestId(`@modal/tron-vote-allocation/row/${address}`);
    readonly voteAllocationRowName = (address: string) =>
        this.voteAllocationRow(address).getByTestId('@modal/tron-vote-allocation/row-name');
    readonly voteAllocationRowVotes = (address: string) =>
        this.voteAllocationRow(address).getByTestId('@modal/tron-vote-allocation/row-votes');
    readonly voteAllocationRowApr = (address: string) =>
        this.voteAllocationRow(address).getByTestId('@modal/tron-vote-allocation/row-apr');
    readonly voteAllocationChangeVotesButton: Locator;
    readonly voteAllocationCloseButton: Locator;

    constructor(private readonly page: Page) {
        this.howItWorksButton = this.page.getByTestId('@staking/tron-header/how-it-works-button');
        this.stakeTitle = this.page.getByTestId('@staking/tron-stake/title');
        this.freezeStep = this.page.getByTestId('@staking/tron-stake/freeze-step');
        this.freezeAmountInput = this.page.getByTestId('@staking/tron-freeze/amount-input');
        this.freezeCurrencySwitch = this.page.getByTestId(
            '@staking/tron-form/currency-switch-button',
        );
        this.freezeMaxButton = this.page.getByTestId('@staking/tron-freeze/max-button');
        this.freezeAvailableBalance = this.page.getByTestId(
            '@staking/tron-freeze/available-balance',
        );
        this.freezeReserveLeftBanner = this.page.getByTestId(
            '@staking/tron-freeze/reserve-left-banner',
        );
        this.freezeReserveRecommendedBanner = this.page.getByTestId(
            '@staking/tron-freeze/reserve-recommended-banner',
        );
        this.freezeAmountError = this.page.getByTestId('@staking/tron-freeze/amount-error');
        this.freezeContinueButton = this.page.getByTestId('@staking/tron-freeze/continue-button');
        this.pendingTransactionTitle = this.page.getByTestId('@pending-transaction/title');

        this.unstakeTitle = this.page.getByTestId('@staking/tron-unstake/title');
        this.unstakeAmountInput = this.page.getByTestId('@staking/tron-unstake/amount-input');
        this.unstakeMaxButton = this.page.getByTestId('@staking/tron-unstake/max-button');
        this.unstakeStakedBalanceAmount = this.page.getByTestId(
            '@staking/tron-unstake/staked-balance/amount-with-symbol',
        );
        this.unstakeAmountError = this.page.getByTestId('@staking/tron-unstake/amount-error');
        this.unstakeResourceReduction = this.page.getByTestId(
            '@staking/tron-unstake/resource-reduction',
        );
        this.unstakeResourceChange = this.page.getByTestId('@staking/tron-unstake/resource-change');
        this.unstakeContinueButton = this.page.getByTestId('@staking/tron-unstake/continue-button');

        this.withdrawTitle = this.page.getByTestId('@staking/tron-withdraw/title');
        this.withdrawAmount = this.page.getByTestId('@staking/tron-withdraw/amount');
        this.withdrawContinueButton = this.page.getByTestId(
            '@staking/tron-withdraw/continue-button',
        );
        this.reviewWithdrawNote = this.page
            .getByTestId('@modal/output-tron-withdraw')
            .getByTestId('@modal/output-value');

        this.claimTitle = this.page.getByTestId('@staking/tron-claim/title');
        this.claimAmount = this.page.getByTestId('@staking/tron-claim/amount');
        this.claimContinueButton = this.page.getByTestId('@staking/tron-claim/continue-button');
        this.reviewClaimNote = this.page
            .getByTestId('@modal/output-tron-claim')
            .getByTestId('@modal/output-value');

        this.voteTitle = this.page.getByTestId('@staking/tron-vote/title');
        this.remainingVotes = this.page.getByTestId('@staking/tron-vote/remaining-votes');
        this.selectRepresentativesButton = this.page.getByTestId(
            '@staking/tron-vote/select-representatives-button',
        );
        this.changeRepresentativesButton = this.page.getByTestId(
            '@staking/tron-vote/change-representatives-button',
        );
        this.votesToAllocateBanner = this.page.getByTestId(
            '@staking/tron-vote/votes-to-allocate-banner',
        );
        this.voteContinueButton = this.page.getByTestId('@staking/tron-vote/continue-button');

        this.selectRepresentativesModal = this.page.getByTestId(
            '@modal/tron-select-representatives',
        );
        this.selectRepresentativesConfirmButton = this.selectRepresentativesModal.getByTestId(
            '@modal/tron-select-representatives/confirm-button',
        );
        this.selectRepresentativesHeading =
            this.selectRepresentativesModal.getByTestId('@modal/header');
        this.selectRepresentativesDescription =
            this.selectRepresentativesModal.getByTestId('@modal/header-paragraph');

        this.reassignVotesModal = this.page.getByTestId('@modal/tron-reassign-votes');
        this.reassignVotesHeading = this.reassignVotesModal.getByTestId('@modal/header');
        this.reassignVotesRemainingVotes = this.reassignVotesModal.getByTestId(
            '@staking/tron-reassign-votes/remaining-votes',
        );
        this.reassignVotesExceedBanner = this.reassignVotesModal.getByTestId(
            '@staking/tron-reassign-votes/votes-exceed-banner',
        );
        this.reassignVotesConfirmButton = this.reassignVotesModal.getByTestId(
            '@modal/tron-reassign-votes/confirm-button',
        );

        this.stakeConsentModal = this.page.getByTestId('@modal/tron-stake-consent');
        this.stakeConsentHeading = this.stakeConsentModal.getByTestId('@modal/header');
        this.stakeConsentDescription =
            this.stakeConsentModal.getByTestId('@modal/header-paragraph');
        this.stakeConsentCheckbox = this.stakeConsentModal.getByTestId(
            '@modal/tron-stake-consent/checkbox',
        );
        this.stakeConsentConfirmButton = this.stakeConsentModal.getByTestId(
            '@modal/tron-stake-consent/confirm-button',
        );

        this.voteConsentModal = this.page.getByTestId('@modal/tron-vote-consent');
        this.voteConsentHeading = this.voteConsentModal.getByTestId('@modal/header');
        this.voteConsentCheckbox = this.voteConsentModal.getByTestId(
            '@modal/tron-vote-consent/checkbox',
        );
        this.voteConsentConfirmButton = this.voteConsentModal.getByTestId(
            '@modal/tron-vote-consent/confirm-button',
        );

        this.reviewResource = this.page
            .getByTestId('@modal/output-resource')
            .getByTestId('@modal/output-value');
        this.reviewVoteAddress = this.page
            .getByTestId('@modal/output-address')
            .getByTestId('@modal/output-value');
        this.reviewVoteCount = this.page
            .getByTestId('@modal/output-votes')
            .getByTestId('@modal/output-value');

        this.completeHeading = this.page.getByTestId('@staking/tron-complete/heading');
        this.completeDescription = this.page.getByTestId('@staking/tron-complete/description');
        this.summaryCard = this.page.getByTestId('@staking/tron-complete/summary-card');
        this.summaryEarnedResource = this.summaryCard.getByTestId(
            '@staking/tron-complete/earned-resource',
        );
        this.summarySuppliedAmount = this.summaryCard.getByTestId(
            '@staking/tron-complete/supplied-amount',
        );
        this.summaryUnstakedAmount = this.summaryCard.getByTestId(
            '@staking/tron-complete/unstaked-amount',
        );
        this.summaryWithdrawnAmount = this.summaryCard.getByTestId(
            '@staking/tron-complete/withdrawn-amount',
        );
        this.summaryClaimedAmount = this.summaryCard.getByTestId(
            '@staking/tron-complete/claimed-amount',
        );
        this.summaryResourceReduction = this.summaryCard.getByTestId(
            '@staking/tron-complete/resource-reduction',
        );
        this.summaryVoteAllocations = this.page.getByTestId(
            '@staking/tron-complete/vote-allocations',
        );
        this.backToOverviewButton = this.page.getByTestId(
            '@staking/tron-complete/back-to-overview-button',
        );

        this.balanceCard = this.page.getByTestId(`${POSITION}/balance`);
        this.stakedAmount = this.page.getByTestId(`${POSITION}/balance/crypto-amount`);
        this.aprRow = this.page.getByTestId('@earn/position/info-row/apy');
        this.aprValue = this.page.getByTestId('@earn/staking-position/rate');
        this.stakeButton = this.page.getByTestId(`${POSITION}/stake-button`);
        this.unstakeButton = this.page.getByTestId(`${POSITION}/unstake-button`);
        this.unassignedVotesBanner = this.page.getByTestId(
            `${POSITION}/tron-unassigned-votes-banner`,
        );
        this.voteButton = this.page.getByTestId(
            `${POSITION}/tron-unassigned-votes-banner/vote-button`,
        );
        this.representativesRow = this.page.getByTestId('@earn/position/info-row/representatives');
        this.resourcesCard = this.page.getByTestId(`${POSITION}/tron-resources-card`);
        this.unstakingCard = this.page.getByTestId(`${POSITION}/tron-unstaking-card`);
        this.unstakingToggle = this.page.getByTestId(`${POSITION}/tron-unstaking-card/toggle`);
        this.unstakingAmount = this.page.getByTestId(
            `${POSITION}/tron-unstaking-card/amount/crypto`,
        );
        this.withdrawReadyCard = this.page.getByTestId(`${POSITION}/withdraw-card`);
        this.withdrawReadyAmount = this.page.getByTestId(`${POSITION}/withdraw-card/amount/crypto`);
        this.withdrawReadyButton = this.page.getByTestId(`${POSITION}/withdraw-card/button`);
        this.rewardsCard = this.page.getByTestId(`${POSITION}/claim-card`);
        this.rewardsAmount = this.page.getByTestId(`${POSITION}/claim-card/amount/crypto`);
        this.claimButton = this.page.getByTestId(`${POSITION}/claim-card/button`);

        this.resourceModal = this.page.getByTestId('@modal/tron-resource');
        this.resourceTotal = this.page.getByTestId('@modal/tron-resource/total');
        this.resourceAvailable = this.page.getByTestId('@modal/tron-resource/available');
        this.delegatedAmount = this.page.getByTestId('@modal/tron-resource/delegated-with-symbol');

        this.voteAllocationModal = this.page.getByTestId('@modal/tron-vote-allocation');
        this.voteAllocationAssignedVotes = this.voteAllocationModal.getByTestId(
            '@modal/tron-vote-allocation/assigned-votes',
        );
        this.voteAllocationChangeVotesButton = this.voteAllocationModal.getByTestId(
            '@modal/tron-vote-allocation/change-votes-button',
        );
        this.voteAllocationCloseButton =
            this.voteAllocationModal.getByTestId('@modal/close-button');
    }

    // The confirmed toast replaces the pending one for the same txid; dismissing the pending toast
    // first keeps the message locator unique.
    @step()
    async dismissToast(type: TronStakingToastType) {
        await this.toastCloseButton(type).click();
        await expect(this.toast(type)).toBeHidden();
    }
}
