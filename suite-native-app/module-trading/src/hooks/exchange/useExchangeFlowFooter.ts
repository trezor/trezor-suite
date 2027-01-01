import { createContext, useContext, useLayoutEffect } from 'react';

import { type ExchangeConfirmingFlowType } from '@suite-native/navigation';

import { type ApprovalButtonProps } from '../../components/exchange/Approval/ApprovalButton';
import { type ConfirmationQuoteDebugViewProps } from '../../components/exchange/Confirmation/ConfirmationQuoteDebugView';
import { type ExchangePreviewFooterProps } from '../../components/exchange/ExchangePreview/ExchangePreviewFooter';

export type ExchangeFlowFooterState =
    | ({ type: 'preview' } & ExchangePreviewFooterProps)
    | ({ type: 'approval' } & ApprovalButtonProps)
    | ({
          type: 'confirming';
          flowType: ExchangeConfirmingFlowType;
          isFailed: boolean;
      } & ConfirmationQuoteDebugViewProps);

export const ExchangeFlowFooterContext = createContext<
    ((state: ExchangeFlowFooterState | undefined) => void) | null
>(null);

export const useExchangeFlowFooter = (state: ExchangeFlowFooterState | undefined) => {
    const setFooterState = useContext(ExchangeFlowFooterContext);
    if (!setFooterState) {
        throw new Error('Exchange flow footer is used outside of the exchange flow layout');
    }

    useLayoutEffect(() => {
        setFooterState(state);
    });

    useLayoutEffect(() => () => setFooterState(undefined), [setFooterState]);
};

export const hasExchangeFlowFooter = (
    state: ExchangeFlowFooterState | undefined,
): state is ExchangeFlowFooterState => !!state && !(state.type === 'confirming' && state.isFailed);
