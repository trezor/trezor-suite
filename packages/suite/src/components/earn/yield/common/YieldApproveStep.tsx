import type { ReactNode } from 'react';

import { Translation } from '@suite/intl';
import type {
    YieldFlowDisplayToken,
    YieldPendingTransactionState,
} from '@suite-common/wallet-core';
import type { AllowanceAction } from '@suite-common/wallet-types';
import { Banner, Button, Column, Row } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';

import {
    EarnAmountCard,
    type EarnAmountCardFiatToggleProps,
    type EarnApproxFiat,
} from '#src/components/earn/common/EarnAmountCard';

import { YieldApprovedAmountCard } from './YieldApprovedAmountCard';
import { YieldPendingTransaction } from './YieldPendingTransaction';

const getApproveButtonTranslationId = (approvalAction: AllowanceAction) => {
    switch (approvalAction) {
        case 'approve':
            return 'TR_EARN_YIELD_APPROVE_TOKEN_BUTTON';
        case 'revoke':
            return 'TR_EARN_YIELD_REVOKE_APPROVAL';
        case 'increase':
            return 'TR_EARN_YIELD_INCREASE_APPROVAL';
        case 'continue':
            return 'TR_CONTINUE';
        default:
            return exhaustive(approvalAction);
    }
};

export type YieldApproveStepProps = {
    token: YieldFlowDisplayToken;
    summaryValue: ReactNode;
    approxFiat?: EarnApproxFiat;
    isDisabled?: boolean;
    isLoading?: boolean;
    /** Current on-chain allowance amount fetched by RPC. */
    approvedAmount?: string;
    isApprovedAmountLoading?: boolean;
    hasApprovedAmountError?: boolean;
    approvalAction: AllowanceAction;
    canRevokeAllowance: boolean;
    warning?: ReactNode;
    pendingApproveTransaction?: YieldPendingTransactionState;
    fiatToggle?: EarnAmountCardFiatToggleProps;
    onMaxClick?: () => void;
    onApprovalSubmit?: () => void;
    onSkip?: () => void;
    onRevoke?: () => void;
    onPendingTxClick: (txid: string) => void;
};

export const YieldApproveStep = ({
    token,
    summaryValue,
    approxFiat,
    isDisabled = false,
    isLoading = false,
    approvedAmount,
    isApprovedAmountLoading = false,
    hasApprovedAmountError = false,
    approvalAction,
    canRevokeAllowance,
    warning,
    pendingApproveTransaction,
    fiatToggle,
    onMaxClick,
    onApprovalSubmit,
    onSkip,
    onRevoke,
    onPendingTxClick,
}: YieldApproveStepProps) => {
    const approveButtonId = getApproveButtonTranslationId(approvalAction);
    const isApprovalPending = !!pendingApproveTransaction;
    const shouldShowRevoke =
        canRevokeAllowance && !isApprovedAmountLoading && !hasApprovedAmountError && !isLoading;
    const revokeAction =
        shouldShowRevoke && onRevoke
            ? { onClick: onRevoke, isDisabled: isApprovalPending }
            : undefined;

    return (
        <Column gap={16}>
            <YieldApprovedAmountCard
                token={token}
                amount={approvedAmount}
                isLoading={isApprovedAmountLoading}
                hasError={hasApprovedAmountError}
                revokeAction={revokeAction}
            />

            <EarnAmountCard
                testIdPrefix="@yield/form"
                tokenSymbol={token.symbol}
                decimals={token.decimals}
                approxFiat={approxFiat}
                summary={{
                    labelTranslationId: 'TR_BALANCE',
                    value: summaryValue,
                    onMaxClick: isApprovalPending ? undefined : onMaxClick,
                }}
                heading={{
                    amountLabelTranslationId: 'AMOUNT',
                }}
                fiatToggle={isApprovalPending ? undefined : fiatToggle}
                warning={warning}
                isDisabled={isApprovalPending}
            />

            <Row gap={8} width="100%">
                <Button
                    size="large"
                    flex="1"
                    data-testid="@yield/form/approve-button"
                    onClick={onApprovalSubmit}
                    isDisabled={isDisabled || isApprovalPending || !onApprovalSubmit}
                    isLoading={isLoading}
                >
                    <Translation id={approveButtonId} values={{ tokenSymbol: token.symbol }} />
                </Button>
                {onSkip && (
                    <Button
                        size="large"
                        intent="neutral"
                        priority="secondary"
                        data-testid="@yield/form/approve-skip-button"
                        onClick={onSkip}
                        isDisabled={isLoading || isApprovalPending}
                    >
                        <Translation id="TR_SKIP" />
                    </Button>
                )}
            </Row>

            {approvalAction === 'revoke' && !isDisabled && (
                <Banner
                    intent="warning"
                    icon={WarningIcon}
                    description={<Translation id="TR_EXCHANGE_APPROVAL_FORM_REVOKE_BANNER" />}
                />
            )}

            {pendingApproveTransaction && (
                <YieldPendingTransaction
                    pendingTransaction={pendingApproveTransaction}
                    onTxClick={onPendingTxClick}
                />
            )}
        </Column>
    );
};
