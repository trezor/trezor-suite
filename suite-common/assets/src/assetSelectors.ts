import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type AssetsRootState = AccountsRootState & DeviceRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetsRootState>();

export const selectAssetTokenInfo = createMemoizedSelector(
    [
        (
            state: AssetsRootState,
            networkSymbol: NetworkSymbol,
            _tokenContract: TokenAddress | undefined,
            deviceKey: DeviceKey | undefined,
        ) => selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol, deviceKey),
        (
            _state: AssetsRootState,
            _networkSymbol: NetworkSymbol,
            tokenContract: TokenAddress | undefined,
        ) => tokenContract,
    ],
    (accounts, tokenContract) => {
        if (!tokenContract) return null;

        const lowerCaseTokenContract = tokenContract.toLowerCase();

        for (const account of accounts) {
            const token = account.tokens?.find(
                accountToken => accountToken.contract.toLowerCase() === lowerCaseTokenContract,
            );

            if (token) return token;
        }

        return null;
    },
);
