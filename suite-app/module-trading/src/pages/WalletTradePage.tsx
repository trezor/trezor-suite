import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectFullSelectedAccount } from '@suite/account';
import { selectIsDebugModeActive } from '@suite/debug';
import { selectSettingsBackRoute } from '@suite/router';
import { type TradingFlowReturnRoute, getTradingTypeByFlowRoute } from '@suite/trading';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type TradingType,
    getTradingPrefilledFromAccountData,
    tradingActions,
} from '@suite-common/trading';
import { type AccountsRootState, selectIsTestnetAccount } from '@suite-common/wallet-core';
import { Column, Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { TradingFormEmbed, WalletLayout } from '@trezor/suite';

// Debug only: account page previewing TradingFormEmbed, revert together with the wallet-trade route
export const WalletTradePage = () => {
    const { dispatch } = useServices(injectDispatch);
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const previousRoute = useSelector(selectSettingsBackRoute);
    const [type, setType] = useState<TradingType>(
        () => getTradingTypeByFlowRoute(previousRoute.name) ?? 'exchange',
    );
    const [isExchangeDexOnly, setIsExchangeDexOnly] = useState(false);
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
            <Column gap={16}>
                {/* TEMPORARY: lets QA test the DEX-only swap preset */}
                <Switch
                    label="DEX-only swap"
                    isChecked={isExchangeDexOnly}
                    onChange={setIsExchangeDexOnly}
                />
                <TradingFormEmbed
                    key={String(isExchangeDexOnly)}
                    deviceKey={selectedDeviceKey}
                    type={type}
                    account={account}
                    onTypeChange={setType}
                    formOptions={{ exchange: { isDexOnly: isExchangeDexOnly } }}
                    returnRoute={returnRoute}
                />
            </Column>
        </WalletLayout>
    );
};
