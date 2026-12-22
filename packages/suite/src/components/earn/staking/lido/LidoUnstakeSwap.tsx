import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import {
    TradingTokenMetadataProvider,
    getCryptoId,
    selectTradingExchangeFormValues,
    selectTradingPrefilledFromAccount,
    toTokenCryptoId,
    tradingActions,
    tradingExchangeActions,
} from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { TradingFormEmbed } from '#src/views/wallet/trading/common/TradingFormEmbed/TradingFormEmbed';

type LidoUnstakeSwapProps = {
    account: Account;
    isReturningFromSwap: boolean;
};

/** The instant exit: the trading swap form, offering the account's wstETH for sale. */
export const LidoUnstakeSwap = ({ account, isReturningFromSwap }: LidoUnstakeSwapProps) => {
    const { dispatch, getState } = useServices(injectDispatch, injectGetState);
    const deployment = getLidoDeployment(account.symbol);
    const wstETHContract = deployment?.wstETH;
    const { key: accountKey, symbol: networkSymbol, index: accountIndex, accountType } = account;

    useEffect(() => {
        const hasSavedSwap = isReturningFromSwap && !!selectTradingExchangeFormValues(getState());
        if (hasSavedSwap || wstETHContract === undefined) {
            return undefined;
        }

        const cryptoId = toTokenCryptoId(networkSymbol, wstETHContract);

        dispatch(tradingExchangeActions.clearQuotesAndParams());
        dispatch(tradingActions.setTradingFromPrefilledAccount({ key: accountKey, cryptoId }));
        dispatch(tradingExchangeActions.setReceiveAccountKey(accountKey));

        return () => {
            const prefill = selectTradingPrefilledFromAccount(getState());
            if (
                (prefill.key === undefined || prefill.key === accountKey) &&
                prefill.cryptoId === cryptoId
            ) {
                dispatch(
                    tradingActions.setTradingFromPrefilledAccount({
                        key: undefined,
                        cryptoId: undefined,
                    }),
                );
            }
        };
    }, [accountKey, dispatch, getState, isReturningFromSwap, networkSymbol, wstETHContract]);

    if (deployment === null) {
        return (
            <Banner intent="warning" description={<Translation id="TR_EARN_LIDO_UNAVAILABLE" />} />
        );
    }

    return (
        <TradingTokenMetadataProvider>
            <TradingFormEmbed
                type="exchange"
                account={account}
                formOptions={{
                    exchange: { isDexOnly: true, receiveCryptoId: getCryptoId(networkSymbol) },
                }}
                returnRoute={{
                    routeName: 'earn-lido-unstake',
                    params: { symbol: networkSymbol, accountIndex, accountType },
                }}
            />
        </TradingTokenMetadataProvider>
    );
};
