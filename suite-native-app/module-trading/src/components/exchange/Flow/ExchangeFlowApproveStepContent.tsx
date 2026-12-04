import { type ReactNode } from 'react';

import { Translation } from '@suite-native/intl';

import { ExchangeFlowApprovalStepLayout } from './ExchangeFlowApprovalStepLayout';

export type ExchangeFlowApproveStepContentProps = {
    coinSymbol?: string;
    isCompact?: boolean;
    limitRow: ReactNode;
    feeRow: ReactNode;
    children?: ReactNode;
};

export const ExchangeFlowApproveStepContent = ({
    coinSymbol,
    isCompact,
    limitRow,
    feeRow,
    children,
}: ExchangeFlowApproveStepContentProps) => (
    <ExchangeFlowApprovalStepLayout
        title={<Translation id="moduleTrading.tradingExchangeFlowScreen.approveStep.title" />}
        description={
            <Translation
                id="moduleTrading.tradingExchangeFlowScreen.approveStep.description"
                values={{ symbol: coinSymbol }}
            />
        }
        isCompact={isCompact}
        limitContent={limitRow}
        feeRow={feeRow}
    >
        {children}
    </ExchangeFlowApprovalStepLayout>
);
