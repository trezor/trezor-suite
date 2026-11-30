import { type ReactNode } from 'react';

import { Divider, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { CurrentStepCardHeader } from '@suite-native/step-cards';

import { RevokeLimitInfoRow } from '../Approval/RevokeLimitInfoRow';

export type ExchangeFlowRevokeStepContentProps = {
    coinSymbol?: string;
    isCompact?: boolean;
    feeRow: ReactNode;
    children?: ReactNode;
};

export const ExchangeFlowRevokeStepContent = ({
    coinSymbol,
    isCompact,
    feeRow,
    children,
}: ExchangeFlowRevokeStepContentProps) => (
    <>
        <CurrentStepCardHeader>
            <Text variant="headline-sm">
                <Translation id="moduleTrading.tradingExchangeFlowScreen.revokeStep.title" />
            </Text>
            <Text variant="body-sm" color="contentSecondary">
                <Translation
                    id="moduleTrading.tradingExchangeFlowScreen.revokeStep.description"
                    values={{ symbol: coinSymbol }}
                />
            </Text>
        </CurrentStepCardHeader>
        <RevokeLimitInfoRow isCompact={isCompact} />
        {!isCompact && <Divider testID="@exchange-flow/revoke/fee-divider" />}
        {feeRow}
        {children}
    </>
);
