import { Translation } from '@suite/intl';
import { type YieldFlowCompleteValue, type YieldWithdrawFlowType } from '@suite-common/wallet-core';

import { YieldFlowComplete } from './YieldFlowComplete';
import { YieldFlowTransferRow } from './YieldFlowTransferRow';

type YieldFlowCompleteWithdrawProps = {
    flowType: YieldWithdrawFlowType;
    input: YieldFlowCompleteValue;
    output: YieldFlowCompleteValue;
    vaultId: string;
};

export const YieldFlowCompleteWithdraw = ({
    flowType,
    input,
    output,
    vaultId,
}: YieldFlowCompleteWithdrawProps) => (
    <YieldFlowComplete
        type={flowType}
        heading={<Translation id="TR_EARN_YIELD_WITHDRAW_COMPLETE" />}
        description={
            <Translation
                id="TR_EARN_YIELD_WITHDRAW_COMPLETE_DESCRIPTION"
                values={{ displaySymbol: output.token.symbol }}
            />
        }
        feedbackContext={{ feature: 'yield', vaultId }}
    >
        <YieldFlowTransferRow
            inputLabelId="TR_EARN_YIELD_WITHDRAWN"
            outputLabelId="TR_RECEIVED"
            input={input}
            output={output}
            receiptTokenSide="input"
        />
    </YieldFlowComplete>
);
