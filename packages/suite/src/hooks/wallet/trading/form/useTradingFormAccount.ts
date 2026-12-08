import { useEffect, useState } from 'react';

import {
    type TradingType,
    getTradingFormCryptoId,
    selectTradingAccountKeyByTradeType,
    selectTradingPrefilledFromAccount,
    tradingActions,
    tradingBuyActions,
    tradingExchangeActions,
    tradingSellActions,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { selectShownTradingFormAccount } from './selectShownTradingFormAccount';

export const useTradingFormAccount = (tradingType: TradingType) => {
    const { dispatch } = useServices(injectDispatch);

    const account = useSelector(state => selectShownTradingFormAccount(state, tradingType));
    const accountKey = useSelector(state => selectTradingAccountKeyByTradeType(state, tradingType));
    const prefilled = useSelector(selectTradingPrefilledFromAccount);
    const cryptoId = getTradingFormCryptoId(account, prefilled, tradingType);
    const [defaultCryptoId, setDefaultCryptoId] = useState(cryptoId);

    if (!defaultCryptoId && cryptoId) {
        setDefaultCryptoId(cryptoId);
    }

    // TODO(#29479): these two chained effects sync the resolved account into redux and then
    // clear the prefill; they will be removed once the account key is set directly from the
    // picker handlers (split empty-vs-full-form).
    useEffect(() => {
        if (!accountKey && account?.key) {
            switch (tradingType) {
                case 'exchange':
                    dispatch(tradingExchangeActions.setTradingAccountKey(account.key));
                    break;
                case 'sell':
                    dispatch(tradingSellActions.setTradingAccountKey(account.key));
                    break;
                case 'buy':
                    dispatch(tradingBuyActions.setTradingAccountKey(account.key));
                    break;
            }
        }
    }, [account?.key, accountKey, dispatch, tradingType]);

    useEffect(() => {
        if (prefilled.key && accountKey) {
            dispatch(
                tradingActions.setTradingFromPrefilledAccount({
                    key: undefined,
                    cryptoId: prefilled.cryptoId,
                }),
            );
        }
    }, [accountKey, dispatch, prefilled.key, prefilled.cryptoId]);

    return {
        tradingAccountKey: account?.key,
        account,
        defaultCryptoId,
    };
};
