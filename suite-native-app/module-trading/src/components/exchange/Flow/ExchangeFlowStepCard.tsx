import { type ReactNode } from 'react';

import { CollapsibleBox } from '@suite-native/atoms';
import { StepCard, type StepCardProps } from '@suite-native/step-cards';
import { exhaustive } from '@trezor/type-utils';

import { ExchangeFlowApprovalRequiredLock } from './ExchangeFlowApprovalRequiredLock';
import { ExchangeFlowStepTitle } from './ExchangeFlowStepTitle';
import { useExchangeApprovalRequiredAlert } from '../../../hooks/exchange/useExchangeApprovalRequiredAlert';
import { type ExchangeFlowStepCard as ExchangeFlowStepCardType } from '../../../utils/exchange/exchangeFlowSteps';

export type ExchangeFlowStepCardProps = ExchangeFlowStepCardType & {
    stepCount: number;
    children: ReactNode;
};

export const ExchangeFlowStepCard = ({
    step,
    role,
    stepNumber,
    stepCount,
    children,
}: ExchangeFlowStepCardProps) => {
    const showApprovalRequiredAlert = useExchangeApprovalRequiredAlert();
    const title = <ExchangeFlowStepTitle step={step} />;
    const isApprovalRequired = step === 'preview';

    const getStepCardProps = (): StepCardProps => {
        switch (role) {
            case 'hidden':
            case 'finished':
                return { variant: 'finished', title };
            case 'current':
                return { variant: 'current', stepNumber, stepCount, children };
            case 'next':
                return {
                    variant: 'next',
                    stepNumber,
                    stepCount,
                    title,
                    accessory: isApprovalRequired && <ExchangeFlowApprovalRequiredLock />,
                    onPress: isApprovalRequired ? showApprovalRequiredAlert : undefined,
                };
            default:
                return exhaustive(role);
        }
    };

    return (
        <CollapsibleBox isCollapsed={role === 'hidden'}>
            <StepCard {...getStepCardProps()} />
        </CollapsibleBox>
    );
};
