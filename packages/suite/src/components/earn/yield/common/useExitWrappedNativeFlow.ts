import { injectDesktopAnalytics } from '@suite/analytics';
import {
    type GotoPayload,
    goBackThunk,
    gotoThunk,
    parseEarnParams,
    selectRouterParams,
} from '@suite/router';
import { events } from '@suite-common/analytics';
import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { selectAssetKeyByRouteParams } from '#src/views/home/AssetDetail/selectRoutedAssetKey';
import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

export const useExitWrappedNativeFlow = (flow: WrappedNativeFlowType) => {
    const { analytics, dispatch, getState } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectGetState,
    );
    const isAssetFirstHome = useIsAssetFirstHome();

    return (action: 'cancel' | 'continue') => {
        const accountParams = parseEarnParams(selectRouterParams(getState()));
        if (!accountParams) return;

        const { symbol, sourceAsset } = accountParams;
        const assetParams = {
            symbol,
            contractAddress: flow === 'unwrap' ? sourceAsset : undefined,
        };
        const returnToAsset =
            isAssetFirstHome &&
            (flow === 'wrap'
                ? sourceAsset === symbol
                : isWrappedNativeToken(symbol, sourceAsset)) &&
            selectAssetKeyByRouteParams(getState(), assetParams) !== undefined;

        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action,
                from: `${flow}-form`,
                to: returnToAsset ? 'asset-detail' : 'account-detail',
                networkSymbol: symbol,
            },
        });

        const fallback: GotoPayload = returnToAsset
            ? { routeName: 'suite-asset', params: assetParams }
            : {
                  routeName: isAssetFirstHome ? 'wallet-index' : 'wallet-tokens',
                  params: accountParams,
              };
        if (isAssetFirstHome && (returnToAsset || !sourceAsset)) {
            dispatch(goBackThunk({ fallback }));
        } else {
            dispatch(gotoThunk(fallback));
        }
    };
};
