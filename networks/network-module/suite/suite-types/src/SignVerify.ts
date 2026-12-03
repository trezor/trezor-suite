import type { FunctionComponent } from 'react';

import type { Account } from '@suite-common/wallet-types';
import type { DeviceIdentity } from '@trezor/connect-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type SignVerifyProps<TNetworkSymbol extends string = NetworkSymbol> = {
    networkSymbol: NetworkSymbol & TNetworkSymbol;
    account: Account;
    device: DeviceIdentity;
};

export type SignVerify<TNetworkSymbol extends string = NetworkSymbol> = {
    Sign: FunctionComponent<SignVerifyProps<TNetworkSymbol>>;
    // Missing when the network cannot verify a message, as on Cardano.
    Verify?: FunctionComponent<SignVerifyProps<TNetworkSymbol>>;
};

/** @serviceContract */
export type GetSignVerify = (networkSymbol: NetworkSymbol) => SignVerify | null;

export type GetSignVerifyDep = {
    getSignVerify: GetSignVerify;
};

export const injectGetSignVerify = (services: any): GetSignVerifyDep => ({
    getSignVerify: services.getSignVerify,
});
