import { type ReactNode, useState } from 'react';

import { VStack } from '@suite-native/atoms';
import { Screen } from '@suite-native/navigation';

import { ExchangeFlowBelowCards } from './ExchangeFlowBelowCards';
import { ExchangeFlowFooter } from './ExchangeFlowFooter';
import { ExchangeFlowScreenHeader } from './ExchangeFlowScreenHeader';
import { ExchangeFlowStepCard } from './ExchangeFlowStepCard';
import {
    ExchangeFlowFooterContext,
    type ExchangeFlowFooterState,
    hasExchangeFlowFooter,
} from '../../../hooks/exchange/useExchangeFlowFooter';
import {
    type ExchangeFlowStatus,
    type ExchangeFlowStep,
    getExchangeFlowStepCards,
} from '../../../utils/exchange/exchangeFlowSteps';

export type ExchangeFlowStepsLayoutProps = {
    approvalStatus: ExchangeFlowStatus;
    currentStep: ExchangeFlowStep;
    children: ReactNode;
};

export const ExchangeFlowStepsLayout = ({
    approvalStatus,
    currentStep,
    children,
}: ExchangeFlowStepsLayoutProps) => {
    const [footerState, setFooterState] = useState<ExchangeFlowFooterState>();
    const { stepCount, cards } = getExchangeFlowStepCards({ approvalStatus, currentStep });

    return (
        <ExchangeFlowFooterContext value={setFooterState}>
            <Screen
                header={<ExchangeFlowScreenHeader />}
                footer={
                    hasExchangeFlowFooter(footerState) ? (
                        <ExchangeFlowFooter state={footerState} />
                    ) : undefined
                }
            >
                <VStack spacing="sp16" flex={1}>
                    <VStack spacing={0}>
                        {cards.map(card => (
                            <ExchangeFlowStepCard key={card.step} {...card} stepCount={stepCount}>
                                {children}
                            </ExchangeFlowStepCard>
                        ))}
                    </VStack>
                    <ExchangeFlowBelowCards state={footerState} />
                </VStack>
            </Screen>
        </ExchangeFlowFooterContext>
    );
};
