import { exhaustive } from '@trezor/type-utils';

import { type ExchangeFlowFooterState } from '../../../hooks/exchange/useExchangeFlowFooter';
import { ApprovalButton } from '../Approval/ApprovalButton';
import { ExchangeConfirmationFooter } from '../Confirmation/ExchangeConfirmationFooter';
import { ExchangePreviewFooter } from '../ExchangePreview';

export type ExchangeFlowFooterProps = {
    state: ExchangeFlowFooterState;
};

export const ExchangeFlowFooter = ({ state }: ExchangeFlowFooterProps) => {
    switch (state.type) {
        case 'preview':
            return (
                <ExchangePreviewFooter
                    isContinueDisabled={state.isContinueDisabled}
                    isContinueLoading={state.isContinueLoading}
                    onSignTransactionNavigation={state.onSignTransactionNavigation}
                />
            );
        case 'approval':
            return (
                <ApprovalButton
                    isReady={state.isReady}
                    isDisabled={state.isDisabled}
                    flowType={state.flowType}
                />
            );
        case 'confirming':
            return <ExchangeConfirmationFooter flowType={state.flowType} />;
        default:
            return exhaustive(state);
    }
};
