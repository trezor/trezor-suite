import type { FunctionComponent } from 'react';

import type { TranslationKey } from '@suite/intl';
import type { Account } from '@suite-common/wallet-types';
import type { DeviceIdentity } from '@trezor/connect-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type SignVerifyProps<TNetworkSymbol extends string = NetworkSymbol> = {
    networkSymbol: NetworkSymbol & TNetworkSymbol;
    account: Account;
    // Ready to sign or verify: the page renders the component only with such a device.
    device: DeviceIdentity;
};

export type SignVerify<TNetworkSymbol extends string = NetworkSymbol> = {
    Component: FunctionComponent<SignVerifyProps<TNetworkSymbol>>;
    title: TranslationKey;
};

/** @serviceContract */
export type GetSignVerify = (networkSymbol: NetworkSymbol) => SignVerify | null;

export type GetSignVerifyDep = {
    getSignVerify: GetSignVerify;
};

export const injectGetSignVerify = (services: any): GetSignVerifyDep => ({
    getSignVerify: services.getSignVerify,
});
