import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectFullSelectedAccount } from '@suite/account';
import { selectIsDebugModeActive } from '@suite/debug';
import { selectSettingsBackRoute } from '@suite/router';
import { type TradingFlowReturnRoute, getTradingTypeByFlowRoute } from '@suite/trading';
import {
    type TradingType,
    getTradingPrefilledFromAccountData,
    tradingActions,
} from '@suite-common/trading';
import { type AccountsRootState, selectIsTestnetAccount } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { TradingFormEmbed, WalletLayout } from '@trezor/suite';

// Debug only: account page previewing TradingFormEmbed, revert together with the wallet-trade route
export const WalletTradePage = () => {
    const { dispatch } = useServices(injectDispatch);
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const previousRoute = useSelector(selectSettingsBackRoute);
    const [type, setType] = useState<TradingType>(
        () => getTradingTypeByFlowRoute(previousRoute.name) ?? 'exchange',
    );
    const loadedAccount = selectedAccount.status === 'loaded' ? selectedAccount.account : undefined;
    const isTestnetAccount = useSelector((state: AccountsRootState) =>
        selectIsTestnetAccount(state, loadedAccount?.key),
    );
    const account = isTestnetAccount ? undefined : loadedAccount;
    const symbol = account?.symbol;
    const accountIndex = account?.index;
    const accountType = account?.accountType;

    const returnRoute = useMemo<TradingFlowReturnRoute | undefined>(
        () =>
            symbol === undefined || accountIndex === undefined || accountType === undefined
                ? undefined
                : { routeName: 'wallet-trade', params: { symbol, accountIndex, accountType } },
        [symbol, accountIndex, accountType],
    );

    useEffect(() => {
        if (!isDebugModeActive || !account) {
            return;
        }

        dispatch(
            tradingActions.setTradingFromPrefilledAccount(
                getTradingPrefilledFromAccountData(account),
            ),
        );
    }, [account, dispatch, isDebugModeActive]);

    if (!isDebugModeActive || !account) {
        return <WalletLayout title="TR_NAV_TRADE" account={selectedAccount} />;
    }

    return (
        <WalletLayout title="TR_NAV_TRADE" account={selectedAccount}>
            <TradingFormEmbed
                type={type}
                account={account}
                onTypeChange={setType}
                returnRoute={returnRoute}
            />
        </WalletLayout>
    );
};
