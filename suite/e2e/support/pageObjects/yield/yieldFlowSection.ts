import { type Locator, type Page } from '@playwright/test';

import { type Rating } from '@suite-common/feedback';

import { step } from '../../common';
import type { DeviceFixture } from '../../device';
import { expect } from '../../testExtends/customMatchers';
import type { DevicePrompt } from '../devicePrompt';

const YIELD_USDC_VAULT_DISPLAY_NAME = ['Trezor Steakhouse', '\n', 'USDC Prime Vault'];

export class YieldFlowSection {
    readonly howItWorksButton: Locator;
    // Approve step
    readonly approvedAmount: Locator;
    readonly amountLabel: Locator;
    readonly amountInput: Locator;
    readonly fiatInput: Locator;
    readonly fiatSwitch: Locator;
    readonly amountUnit: Locator;
    readonly summaryLabel: Locator;
    readonly summaryAmount: Locator;
    readonly approveButton: Locator;
    readonly approveSkipButton: Locator;
    // Continue button of the shared allowance approve modal opened by the approve step
    readonly approveModalContinueButton: Locator;
    readonly approveModalCloseButton: Locator;
    readonly pendingTransactionLabel: Locator;
    readonly pendingTransactionId: Locator;
    // Transaction detail modal opened from the pending transaction ID
    readonly transactionDetailTxid: Locator;
    // Wrap step (wrapped-native vaults only)
    readonly wrapButton: Locator;
    readonly wrapSkipButton: Locator;
    readonly wrapReceivingAmount: Locator;
    // Unwrap step (wrapped-native vaults only)
    readonly unwrapButton: Locator;
    readonly unwrapSkipButton: Locator;
    // Amount validation warnings shared by the flow steps
    readonly insufficientFundsWarning: Locator;
    readonly reserveRecommendationWarning: Locator;
    readonly approvalTooLowWarning: Locator;
    readonly approveOverBalanceWarning: Locator;
    readonly modifyApprovalButton: Locator;
    // Deposit step
    readonly depositButton: Locator;
    readonly depositedToast: Locator;
    readonly withdrawButton: Locator;
    readonly unitToggleButton: Locator;
    readonly maxButton: Locator;
    readonly maxWithdrawInfoBanner: Locator;
    readonly withdrawnToast: Locator;
    // Claim step
    readonly claimHeading: Locator;
    readonly claimButton: Locator;
    readonly claimFeeWarning: Locator;
    readonly claimRewardsList: Locator;
    readonly claimedToast: Locator;
    readonly claimedToastMessage: Locator;
    // Flow-complete screen
    readonly flowCompleteHeading: Locator;
    readonly flowCompleteStatus: Locator;
    readonly flowCompleteApy: Locator;
    readonly flowCompleteTransferInputAmount: Locator;
    readonly flowCompleteTransferOutputAmount: Locator;
    readonly flowCompleteRewardsList: Locator;
    readonly backToOverviewButton: Locator;
    readonly feedbackFormTextarea: Locator;
    readonly feedbackFormSubmitButton: Locator;
    readonly feedbackSuccessHeading: Locator;
    readonly feedbackRating = (rating: Rating): Locator =>
        this.page.getByTestId(`@feedback/card/rating/${rating}`);

    constructor(
        private readonly page: Page,
        private readonly device: DeviceFixture,
        private readonly devicePrompt: DevicePrompt,
    ) {
        this.howItWorksButton = this.page.getByTestId('@yield/page-header/how-it-works-button');
        this.approvedAmount = this.page.getByTestId('@yield/approve/approved-amount-with-symbol');
        this.amountLabel = this.page.getByTestId('@yield/form/amount-label');
        this.amountInput = this.page.getByTestId('@yield/form/amount-input');
        this.fiatInput = this.page.getByTestId('@yield/form/fiat-input');
        this.fiatSwitch = this.page.getByTestId('@yield/form/fiat-switch');
        this.amountUnit = this.page.getByTestId('@yield/form/amount-unit');
        this.summaryLabel = this.page.getByTestId('@yield/form/summary-label');
        this.summaryAmount = this.page.getByTestId('@yield/form/summary-amount-with-symbol');
        this.approveButton = this.page.getByTestId('@yield/form/approve-button');
        this.approveSkipButton = this.page.getByTestId('@yield/form/approve-skip-button');
        this.approveModalContinueButton = this.page.getByTestId('@modal/approve/continue-button');
        this.approveModalCloseButton = this.page.getByTestId('@modal/close-button');
        this.pendingTransactionLabel = this.page.getByTestId('@pending-transaction/title');
        this.pendingTransactionId = this.page.getByTestId('@pending-transaction/txid/value');
        this.transactionDetailTxid = this.page.getByTestId('@tx-detail/txid-value');
        this.wrapButton = this.page.getByTestId('@yield/form/wrap-button');
        this.wrapSkipButton = this.page.getByTestId('@yield/form/wrap-skip-button');
        this.wrapReceivingAmount = this.page.getByTestId(
            '@yield/form/wrap-receiving-amount-with-symbol',
        );
        this.unwrapButton = this.page.getByTestId('@yield/form/unwrap-button');
        this.unwrapSkipButton = this.page.getByTestId('@yield/form/unwrap-skip-button');
        this.insufficientFundsWarning = this.page.getByTestId('@yield/warning/insufficient-funds');
        this.reserveRecommendationWarning = this.page.getByTestId(
            '@yield/warning/reserve-recommendation',
        );
        this.approvalTooLowWarning = this.page.getByTestId('@yield/warning/approval-too-low');
        this.approveOverBalanceWarning = this.page.getByTestId(
            '@yield/warning/approve-over-balance',
        );
        this.modifyApprovalButton = this.page.getByTestId('@yield/warning/modify-approval-button');
        this.depositButton = this.page.getByTestId('@yield/form/deposit-button');
        this.depositedToast = this.page.getByTestId('@toast/tx-yield-deposit');
        this.withdrawButton = this.page.getByTestId('@yield/form/withdraw-button');
        this.unitToggleButton = this.page.getByTestId('@yield/form/unit-toggle-button');
        this.maxButton = this.page.getByTestId('@yield/form/max-button');
        this.maxWithdrawInfoBanner = this.page.getByTestId('@yield/form/max-withdraw-info');
        this.withdrawnToast = this.page.getByTestId('@toast/tx-yield-withdraw');
        this.claimHeading = this.page.getByTestId('@yield/claim/heading');
        this.claimButton = this.page.getByTestId('@yield/claim/claim-button');
        this.claimFeeWarning = this.page.getByTestId('@yield/claim/fee-warning');
        this.claimRewardsList = this.page.getByTestId('@yield/claim/rewards-list');
        this.claimedToast = this.page.getByTestId('@toast/tx-yield-claim');
        this.claimedToastMessage = this.page.getByTestId('@toast/tx-yield-claim/message');
        this.flowCompleteHeading = this.page.getByTestId('@yield/flow-complete/heading');
        this.flowCompleteStatus = this.page.getByTestId('@yield/flow-complete/status');
        this.flowCompleteApy = this.page.getByTestId('@earn/dashboard/apy-percentage');
        this.flowCompleteTransferInputAmount = this.page.getByTestId(
            '@yield/flow-complete/transfer/input-with-symbol',
        );
        this.flowCompleteTransferOutputAmount = this.page.getByTestId(
            '@yield/flow-complete/transfer/output-with-symbol',
        );
        this.flowCompleteRewardsList = this.page.getByTestId('@yield/flow-complete/rewards-list');
        this.backToOverviewButton = this.page.getByTestId(
            '@yield/flow-complete/back-to-overview-button',
        );
        this.feedbackFormTextarea = this.page.getByTestId('@feedback/form-modal/textarea');
        this.feedbackFormSubmitButton = this.page.getByTestId('@feedback/form-modal/submit-button');
        this.feedbackSuccessHeading = this.page.getByTestId('@feedback/card/success-heading');
    }

    @step()
    async confirmUsdcRedemption(shares: string, expectedFee?: string) {
        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await expect(this.device).toShowOnDisplay({
            T3W1: {
                header: { title: 'Redeem' },
                body: [['Review details to', '\n', 'redeem from vault.']],
                actions: { right_button: 'Confirm' },
            },
        });
        await this.devicePrompt.waitForPromptAndClick();
        await expect(this.device).toShowOnDisplay({
            T3W1: {
                header: { title: 'Redeem' },
                body: [['Redeem from'], YIELD_USDC_VAULT_DISPLAY_NAME],
                actions: { right_button: 'Continue' },
            },
        });
        await this.device.pressYes();
        await expect(this.device).toShowOnDisplay({
            T3W1: {
                header: { title: 'Redeem' },
                body: [
                    ['Redeem amount'],
                    this.device.wrapText(`${shares} trSHUSDCp`, {
                        isAmount: true,
                        wrapByWords: true,
                    }),
                    ['Chain'],
                    ['Ethereum'],
                ],
                actions: { right_button: 'Continue' },
            },
        });
        await this.device.pressYes();
        const fee = this.devicePrompt.cryptoAmountWithSymbolOf('fee');
        if (expectedFee) {
            await expect(fee).toHaveText(expectedFee);
        }
        const maxFee = await fee.innerText();
        await expect(this.device).toShowOnDisplay({
            T3W1: {
                header: { title: 'Redeem' },
                body: [['Maximum fee'], this.device.wrapText(maxFee, { isAmount: true })],
                actions: { right_button: 'Hold to sign' },
            },
        });
        await this.devicePrompt.waitForFinalPromptAndConfirm();
    }

    // Token symbol shown in the claim review modal's "Reward tokens" step.
    claimReviewRewardToken(tokenAddress: string): Locator {
        return this.page
            .getByTestId(`@modal/output-reward-${tokenAddress}`)
            .getByTestId('@modal/output-value');
    }

    private rewardItem(list: Locator, tokenSymbol: string): Locator {
        return list.getByTestId(`@yield/rewards/item/${tokenSymbol.toLowerCase()}`);
    }

    claimRewardAmount(tokenSymbol: string): Locator {
        return this.rewardItem(this.claimRewardsList, tokenSymbol).getByTestId(
            '@yield/rewards/reward-amount-with-symbol',
        );
    }

    claimRewardFiatAmount(tokenSymbol: string): Locator {
        return this.rewardItem(this.claimRewardsList, tokenSymbol).getByTestId(
            '@yield/rewards/reward-fiat-amount',
        );
    }

    flowCompleteRewardAmount(tokenSymbol: string): Locator {
        return this.rewardItem(this.flowCompleteRewardsList, tokenSymbol).getByTestId(
            '@yield/rewards/reward-amount-with-symbol',
        );
    }

    flowCompleteRewardFiatAmount(tokenSymbol: string): Locator {
        return this.rewardItem(this.flowCompleteRewardsList, tokenSymbol).getByTestId(
            '@yield/rewards/reward-fiat-amount',
        );
    }
}
