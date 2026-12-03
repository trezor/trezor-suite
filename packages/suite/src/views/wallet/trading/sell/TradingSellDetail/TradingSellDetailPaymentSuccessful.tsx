import { type SellFiatTrade, type SellProviderInfo } from 'invity-api';

import { Translation } from '@suite/intl';
import { leaveTradingFlowThunk } from '@suite/trading';
import { tradingThunks } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { Button, Illustration } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { TradingDetailTerminalDetails } from '#src/views/wallet/trading/common/TradingDetail/TradingDetailTerminalDetails';
import { TradingDetailTerminalState } from '#src/views/wallet/trading/common/TradingDetail/TradingDetailTerminalState';

type TradingSellDetailPaymentSuccessfulProps = {
    trade: SellFiatTrade;
    account?: Account;
    provider?: SellProviderInfo;
};

export const TradingSellDetailPaymentSuccessful = ({
    trade,
    account,
    provider,
}: TradingSellDetailPaymentSuccessfulProps) => {
    const { dispatch } = useServices(injectDispatch);

    const handleClick = () => {
        dispatch(tradingThunks.clearQuotesAndParamsByTradingTypeThunk({ tradingType: 'sell' }));
        dispatch(
            leaveTradingFlowThunk({
                fallback: { routeName: 'wallet-trading-sell' },
            }),
        );
    };

    return (
        <TradingDetailTerminalState
            artwork={<Illustration name="tradeSuccess" width={120} />}
            title={<Translation id="TR_SELL_DETAIL_COMPLETE_TITLE" />}
            description={<Translation id="TR_SELL_DETAIL_COMPLETE_TEXT" />}
            action={
                <Button onClick={handleClick} size="large">
                    <Translation id="TR_SELL_DETAIL_COMPLETE_BUTTON" />
                </Button>
            }
        >
            <TradingDetailTerminalDetails
                provider={provider}
                trade={trade}
                account={account}
                txId={trade.txid}
            />
        </TradingDetailTerminalState>
    );
};
