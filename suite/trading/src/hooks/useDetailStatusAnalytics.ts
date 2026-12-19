import { useEffect } from 'react';
import { usePrevious } from 'react-use';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type EventInstance } from '@suite-common/analytics';
import { type TradingTransactionStatus, type TradingType } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';

export type DetailStatusStep = EventInstance<typeof events.tradeStatusEvent>['payload']['status'];

type UseDetailStatusAnalyticsParams = {
    tradeType: TradingType;
    tradeStatus: TradingTransactionStatus;
    statusStep: DetailStatusStep | undefined;
};

export const useDetailStatusAnalytics = ({
    tradeType,
    tradeStatus,
    statusStep,
}: UseDetailStatusAnalyticsParams) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const previousTradeStatus = usePrevious(tradeStatus);

    useEffect(() => {
        if (!previousTradeStatus || previousTradeStatus === tradeStatus || !statusStep) {
            return;
        }

        analytics.report({
            type: events.tradeStatusEvent.name,
            payload: {
                type: tradeType,
                status: statusStep,
            },
        });
    }, [analytics, previousTradeStatus, statusStep, tradeStatus, tradeType]);
};
