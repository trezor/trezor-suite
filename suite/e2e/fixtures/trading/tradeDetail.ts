import { TranslationKey } from '@suite/intl';

import { TradeStatusPhase } from './statusFlow';
import { MOCK_PROVIDER_STATUS_ORIGIN } from '../../support/mocks/trading/tradingMock';

export const MOCK_TXID = 'ab'.repeat(32);

export type TradeDetailState<TStatus extends string> = TradeStatusPhase & {
    status: TStatus;
    headerTranslationKey?: TranslationKey;
    isStatusUrlHidden?: boolean;
    txid?: string;
    hasStatusLink: boolean;
    hasTxid: boolean;
    hasPaymentInterruptionBanner: boolean;
};

export type TradeDetailMockData<TStatus extends string> = Pick<
    TradeDetailState<TStatus>,
    'status' | 'isStatusUrlHidden' | 'txid'
>;

export const getTradeDetailOrderId = (tradeType: string, status: string) =>
    `${tradeType}-detail-${status.toLowerCase()}`;

export const getMockStatusUrl = (
    { isStatusUrlHidden }: TradeDetailMockData<string>,
    orderId: string,
) => (isStatusUrlHidden ? null : `${MOCK_PROVIDER_STATUS_ORIGIN}/${orderId}`);
