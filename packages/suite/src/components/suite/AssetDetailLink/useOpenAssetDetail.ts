import { gotoThunk } from '@suite/router';
import { selectWalletAssetKey, selectWalletAssetNetworkSymbol } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

type UseOpenAssetDetailParams = {
    deviceKey: DeviceKey | undefined;
    symbol: NetworkSymbol;
    contractAddress?: TokenAddress;
};

export const useOpenAssetDetail = ({
    deviceKey,
    symbol,
    contractAddress,
}: UseOpenAssetDetailParams): (() => void) | undefined => {
    const { dispatch } = useServices(injectDispatch);
    const isAssetDetailEnabled = useIsAssetFirstHome();
    const assetKey = useSelector(state => selectWalletAssetKey(state, symbol, contractAddress));
    const isAssetDetailAvailable = useSelector(
        state =>
            selectWalletAssetNetworkSymbol(state, assetKey, undefined, deviceKey) !== undefined,
    );

    if (!isAssetDetailEnabled || !isAssetDetailAvailable) {
        return undefined;
    }

    return () =>
        dispatch(gotoThunk({ routeName: 'suite-asset', params: { symbol, contractAddress } }));
};
