import { type ExchangeProviderInfo, type ExchangeTrade } from 'invity-api';

import { Translation } from '@suite/intl';
import { leaveTradingFlowThunk } from '@suite/trading';
import { tradingThunks } from '@suite-common/trading';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { TradingDetailTerminalDetails } from '#src/views/wallet/trading/common/TradingDetail/TradingDetailTerminalDetails';
import { TradingDetailTerminalState } from '#src/views/wallet/trading/common/TradingDetail/TradingDetailTerminalState';
import { getTradingProviderName } from '#src/views/wallet/trading/common/TradingDetail/utils';

type TradingExchangeDetailPaymentReturnedProps = {
    trade: ExchangeTrade;
    account?: Account;
    receiveAccountKey?: AccountKey;
    provider?: ExchangeProviderInfo;
};

export const TradingExchangeDetailPaymentReturned = ({
    trade,
    account,
    receiveAccountKey,
    provider,
}: TradingExchangeDetailPaymentReturnedProps) => {
    const { dispatch } = useServices(injectDispatch);

    const handleClick = () => {
        dispatch(tradingThunks.clearQuotesAndParamsByTradingTypeThunk({ tradingType: 'exchange' }));
        dispatch(
            leaveTradingFlowThunk({
                fallback: { routeName: 'wallet-trading-exchange' },
            }),
        );
    };

    return (
        <TradingDetailTerminalState
            title={<Translation id="TR_EXCHANGE_DETAIL_RETURNED_TITLE" />}
            description={
                <Translation
                    id="TR_EXCHANGE_DETAIL_RETURNED_TEXT"
                    values={{ providerName: getTradingProviderName(provider) }}
                />
            }
            action={
                <Button onClick={handleClick} size="large">
                    <Translation id="TR_EXCHANGE_DETAIL_RETURNED_BUTTON" />
                </Button>
            }
        >
            <TradingDetailTerminalDetails
                provider={provider}
                trade={trade}
                account={account}
                receiveAccountKey={receiveAccountKey}
                txId={trade.receiveTxHash}
            />
        </TradingDetailTerminalState>
    );
};
