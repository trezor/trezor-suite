import { Locator, Page } from '@playwright/test';

import { type ApprovalFlowStepType } from '@suite-common/trading';
import { type AllowanceLimitType, type AllowanceStepVariant } from '@suite-common/wallet-types';

import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

export class TradingApprovalStepsSection {
    readonly section: Locator;
    readonly approvalStep = (type: ApprovalFlowStepType) =>
        this.section.getByTestId(`@approval-step/${type}`);
    readonly approvalStepLabel = (type: ApprovalFlowStepType) =>
        this.section.getByTestId(`@approval-step/${type}/label`);
    readonly approvalRequiredBadge: Locator;
    readonly limitButton = (variant: AllowanceStepVariant) =>
        this.approvalStep(variant).getByTestId('@approval-step/limit');
    readonly feeButton = (variant: AllowanceStepVariant) =>
        this.approvalStep(variant).getByTestId('@approval-step/fee');
    readonly continueButton = (variant: AllowanceStepVariant) =>
        this.approvalStep(variant).getByTestId('@approval-step/continue');
    readonly transactionId = (variant: AllowanceStepVariant) =>
        this.approvalStep(variant).getByTestId('@approval-step/txid-value');
    readonly limitModal: Locator;
    readonly limitModalOption = (limitType: AllowanceLimitType) =>
        this.limitModal.getByTestId(`@approval-limit-modal/${limitType}`);

    constructor(private readonly page: Page) {
        this.section = this.page.getByTestId('@approval-steps');
        this.approvalRequiredBadge = this.approvalStep('swap').getByTestId(
            '@approval-step/required-badge',
        );
        this.limitModal = this.page.getByTestId('@approval-limit-modal');
    }

    @step()
    async expectStepOrder(...types: ApprovalFlowStepType[]) {
        for (const [index, type] of types.entries()) {
            await expect(this.approvalStepLabel(type)).toHaveTranslation('TR_STEP_OF_TOTAL', {
                values: { index: index + 1, total: types.length },
            });
        }
    }

    @step()
    async selectLimit(variant: AllowanceStepVariant, limitType: AllowanceLimitType) {
        await this.limitButton(variant).click();
        await this.limitModalOption(limitType).click();
        await expect(this.limitModal).toBeHidden();
    }
}
