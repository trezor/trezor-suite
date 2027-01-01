import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite-native/intl';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';

import { ExchangeFlowApprovalFeeSelectorRow } from './ExchangeFlowApprovalFeeSelectorRow';
import { ExchangeFlowRevokeStepContent } from './ExchangeFlowRevokeStepContent';
import { ExchangeFlowStepError } from './ExchangeFlowStepError';
import { useExchangeApprovalStep } from '../../../hooks/exchange/Approval/useExchangeApprovalStep';
import { useExchangeFlowFooter } from '../../../hooks/exchange/useExchangeFlowFooter';

export type ExchangeFlowRevokeStepProps = {
    shouldIncreaseLimit?: boolean;
};

export const ExchangeFlowRevokeStep = ({ shouldIncreaseLimit }: ExchangeFlowRevokeStepProps) => {
    const { quote, coinSymbol, isReady, isDisabled } = useExchangeApprovalStep({
        variant: 'revoke',
    });
    const account = useSelector(selectExchangeSelectedSendAccount);
    const isStepAvailable = !!quote && !!account;

    useExchangeFlowFooter(
        isStepAvailable
            ? {
                  type: 'approval',
                  isReady,
                  isDisabled,
                  flowType: shouldIncreaseLimit ? 'revoke-and-approve' : 'revoke',
              }
            : undefined,
    );

    useEffect(() => {
        if (!account) {
            console.error('No account selected for exchange revoke details');
        }
    }, [account]);

    if (!quote || !account) {
        return (
            <ExchangeFlowStepError
                title={
                    <Translation id="moduleTrading.tradingExchangeRevokeScreen.revokeErrorAlert" />
                }
            />
        );
    }

    return (
        <ExchangeFlowRevokeStepContent coinSymbol={coinSymbol}>
            <ExchangeFlowApprovalFeeSelectorRow accountKey={account.key} />
        </ExchangeFlowRevokeStepContent>
    );
};
