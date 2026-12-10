import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader, type TradingStackRoutes } from '@suite-native/navigation';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';
import { type TradingStackScreenProps } from '@suite-native/trading-types';

import { ApprovalButton } from '../components/exchange/Approval/ApprovalButton';
import { ExchangeFlowApprovalFeeSelectorRow } from '../components/exchange/Flow/ExchangeFlowApprovalFeeSelectorRow';
import { ExchangeFlowRevokeStepContent } from '../components/exchange/Flow/ExchangeFlowRevokeStepContent';
import { ExchangeFlowScreenHeader } from '../components/exchange/Flow/ExchangeFlowScreenHeader';
import { ExchangeFlowStepsLayout } from '../components/exchange/Flow/ExchangeFlowStepsLayout';
import { useExchangeApprovalStep } from '../hooks/exchange/Approval/useExchangeApprovalStep';

type TradingExchangeRevokeScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingExchangeRevoke>;

const RevokeErrorScreen = () => (
    <Screen header={<ScreenHeader closeActionType="back" />}>
        <BannerInline
            title={<Translation id="moduleTrading.tradingExchangeRevokeScreen.revokeErrorAlert" />}
            intent="critical"
        />
    </Screen>
);

export const TradingExchangeRevokeScreen = ({
    route: { params },
}: TradingExchangeRevokeScreenProps) => {
    const { shouldIncreaseLimit } = params;
    const { quote, coinSymbol, isReady, isDisabled } = useExchangeApprovalStep({
        variant: 'revoke',
    });
    const account = useSelector(selectExchangeSelectedSendAccount);

    useEffect(() => {
        if (!account) {
            console.error('No account selected for exchange revoke details');
        }
    }, [account]);

    if (!quote || !account) {
        return <RevokeErrorScreen />;
    }

    return (
        <ExchangeFlowStepsLayout
            approvalStatus={shouldIncreaseLimit ? 'needs_revoke' : 'revoke_only'}
            currentStep="revoke"
            header={<ExchangeFlowScreenHeader />}
            footer={
                <ApprovalButton
                    isReady={isReady}
                    isDisabled={isDisabled}
                    flowType={shouldIncreaseLimit ? 'revoke-and-approve' : 'revoke'}
                />
            }
        >
            <ExchangeFlowRevokeStepContent coinSymbol={coinSymbol}>
                <ExchangeFlowApprovalFeeSelectorRow accountKey={account.key} />
            </ExchangeFlowRevokeStepContent>
        </ExchangeFlowStepsLayout>
    );
};
