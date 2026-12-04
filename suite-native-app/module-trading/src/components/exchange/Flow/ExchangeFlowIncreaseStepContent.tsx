import { type ReactNode } from 'react';

import { Translation } from '@suite-native/intl';

import { ExchangeFlowApprovalStepLayout } from './ExchangeFlowApprovalStepLayout';
import { OriginalLimit } from '../Approval/OriginalLimit';

export type ExchangeFlowIncreaseStepContentProps = {
    coinSymbol?: string;
    isCompact?: boolean;
    limitRow: ReactNode;
    children: ReactNode;
};

export const ExchangeFlowIncreaseStepContent = ({
    coinSymbol,
    isCompact,
    limitRow,
    children,
}: ExchangeFlowIncreaseStepContentProps) => (
    <ExchangeFlowApprovalStepLayout
        title={<Translation id="moduleTrading.tradingExchangeFlowScreen.increaseStep.title" />}
        description={
            <Translation
                id="moduleTrading.tradingExchangeFlowScreen.increaseStep.description"
                values={{ symbol: coinSymbol }}
            />
        }
        isCompact={isCompact}
        limitContent={
            <>
                <OriginalLimit isCompact={isCompact} />
                {limitRow}
            </>
        }
    >
        {children}
    </ExchangeFlowApprovalStepLayout>
);
