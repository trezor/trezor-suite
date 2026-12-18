import { type ReactNode } from 'react';

import { Translation } from '@suite-native/intl';

import { ExchangeFlowApprovalStepLayout } from './ExchangeFlowApprovalStepLayout';
import { RevokeLimitInfoRow } from '../Approval/RevokeLimitInfoRow';

export type ExchangeFlowRevokeStepContentProps = {
    coinSymbol?: string;
    isCompact?: boolean;
    children: ReactNode;
};

export const ExchangeFlowRevokeStepContent = ({
    coinSymbol,
    isCompact,
    children,
}: ExchangeFlowRevokeStepContentProps) => (
    <ExchangeFlowApprovalStepLayout
        title={<Translation id="moduleTrading.tradingExchangeFlowScreen.revokeStep.title" />}
        description={
            <Translation
                id="moduleTrading.tradingExchangeFlowScreen.revokeStep.description"
                values={{ symbol: coinSymbol }}
            />
        }
        isCompact={isCompact}
        limitContent={<RevokeLimitInfoRow isCompact={isCompact} />}
    >
        {children}
    </ExchangeFlowApprovalStepLayout>
);
