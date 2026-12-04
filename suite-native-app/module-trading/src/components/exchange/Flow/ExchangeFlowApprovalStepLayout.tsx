import { type ReactNode } from 'react';

import { Divider, Text } from '@suite-native/atoms';
import { CurrentStepCardHeader } from '@suite-native/step-cards';

export type ExchangeFlowApprovalStepLayoutProps = {
    title: ReactNode;
    description: ReactNode;
    isCompact?: boolean;
    limitContent: ReactNode;
    feeRow: ReactNode;
    children?: ReactNode;
};

export const ExchangeFlowApprovalStepLayout = ({
    title,
    description,
    isCompact,
    limitContent,
    feeRow,
    children,
}: ExchangeFlowApprovalStepLayoutProps) => (
    <>
        <CurrentStepCardHeader>
            <Text variant="headline-sm">{title}</Text>
            <Text variant="body-sm" color="contentSecondary">
                {description}
            </Text>
        </CurrentStepCardHeader>
        {limitContent}
        {!isCompact && <Divider testID="@exchange-flow/approval/fee-divider" />}
        {feeRow}
        {children}
    </>
);
