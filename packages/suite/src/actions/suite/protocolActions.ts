import { type UnknownAction, createAction } from '@reduxjs/toolkit';
import { type ThunkDispatch } from 'redux-thunk';

import type { DesktopAnalyticsDep } from '@suite/analytics';
import {
    type AnchorSettingSection,
    type GotoThunkState,
    SettingsAnchor,
    type SuiteRouterHistoryDep,
    gotoThunk,
    mapAnchorToRoute,
    onLocationChangeThunk,
} from '@suite/router';
import {
    type HandleCoinProtocolUriThunkState,
    handleCoinProtocolUriThunk,
} from '@suite/transfer-uri';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type TradingRootState,
    resolveTradingRedirectDeeplink,
    selectTradingTrades,
} from '@suite-common/trading';
import {
    type WalletConnectInitThunkDeps,
    type WalletConnectInitThunkState,
} from '@suite-common/walletconnect';
import * as walletConnectActions from '@suite-common/walletconnect';
import { type WithServices } from '@trezor/redux-utils';
import {
    SUITE_ANCHOR_DEEPLINK_PREFIX,
    SUITE_BRIDGE_DEEPLINK,
    SUITE_TRADING_REDIRECT_DEEPLINKS,
    SUITE_WALLETCONNECT_DEEPLINK,
} from '@trezor/urls';
import { isArrayMember, safeParseUrl } from '@trezor/utils';

import type { SendFormState } from '#src/reducers/suite/protocolState';

import * as PROTOCOL from './constants/protocolConstants';

export const saveCoinProtocol = createAction(
    PROTOCOL.SAVE_COIN_PROTOCOL,
    (payload: SendFormState) => ({ payload }),
);

export const fillSendForm = createAction<boolean>(PROTOCOL.FILL_SEND_FORM);

export const resetProtocol = createAction(PROTOCOL.RESET);

export type HandleProtocolRequestThunkState = GotoThunkState &
    WalletConnectInitThunkState &
    HandleCoinProtocolUriThunkState &
    TradingRootState;

export type HandleProtocolRequestThunkDeps = WithServices<
    DesktopAnalyticsDep & SuiteRouterHistoryDep
>;

export type HandleProtocolRequestDispatchDeps = HandleProtocolRequestThunkDeps &
    WalletConnectInitThunkDeps;

export const handleProtocolRequestThunk =
    (uri: string) =>
    (
        dispatch: ThunkDispatch<
            HandleProtocolRequestThunkState,
            HandleProtocolRequestDispatchDeps,
            UnknownAction
        >,
        getState: () => HandleProtocolRequestThunkState,
        extra: HandleProtocolRequestThunkDeps,
    ) => {
        dispatch(handleCoinProtocolUriThunk(uri, saveCoinProtocol));

        if (uri?.startsWith(SUITE_BRIDGE_DEEPLINK)) {
            dispatch(
                gotoThunk({ routeName: 'suite-bridge-requested', params: { cancelable: true } }),
            );
        } else if (uri?.startsWith(SUITE_WALLETCONNECT_DEEPLINK)) {
            const parsedUri = safeParseUrl(uri);
            const wcUri = parsedUri?.searchParams?.get('uri');
            if (wcUri) {
                dispatch(walletConnectActions.walletConnectPairThunk({ uri: wcUri }))
                    .unwrap()
                    .catch(error => {
                        dispatch(
                            notificationsActions.addToast({
                                type: 'error',
                                error: error.message,
                            }),
                        );
                    });
            }
        } else if (uri?.startsWith(SUITE_ANCHOR_DEEPLINK_PREFIX)) {
            const anchor = uri.replace(SUITE_ANCHOR_DEEPLINK_PREFIX, '');

            if (isArrayMember(anchor, Object.values(SettingsAnchor))) {
                const [domain] = anchor.split('/');

                const targetRoute =
                    mapAnchorToRoute[domain?.replace(/^@/, '') as AnchorSettingSection];
                dispatch(gotoThunk({ routeName: targetRoute, anchor }));
            }
        } else if (
            Object.values(SUITE_TRADING_REDIRECT_DEEPLINKS).some(deeplink =>
                uri?.startsWith(deeplink),
            )
        ) {
            const resolution = resolveTradingRedirectDeeplink({
                uri,
                trades: selectTradingTrades(getState()),
            });

            if (resolution?.type === 'apply') {
                const path = {
                    pathname: '/coinmarket-redirect',
                    hash: `#${resolution.hash}`,
                } as const;
                extra.services.suiteRouterHistory.navigate(path);
                dispatch(onLocationChangeThunk(path));
            } else if (resolution?.type === 'form') {
                dispatch(gotoThunk({ routeName: `wallet-trading-${resolution.tradeType}` }));
            }
        }
    };
