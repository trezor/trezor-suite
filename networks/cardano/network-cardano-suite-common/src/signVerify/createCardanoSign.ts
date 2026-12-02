import type { DeviceIdentity } from '@trezor/connect-common';
import type { CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import {
    type AccountType,
    type SignVerifyReporterDep,
    withReadyDevice,
} from '@trezor/network-module-suite-common-types';

import {
    type CardanoSignParams,
    type CardanoSignResult,
    type SignCardanoMessageDep,
} from './createSignCardanoMessage';

export type CardanoSignContext = {
    networkSymbol: CardanoNetworkSymbol;
    accountIndex: number;
    accountType: AccountType;
    // The ready device, `undefined` when none can sign now.
    device: DeviceIdentity | undefined;
};

export type CardanoSignDeps = SignCardanoMessageDep & SignVerifyReporterDep;

export type CardanoSign = (
    context: CardanoSignContext,
    params: CardanoSignParams,
) => Promise<CardanoSignResult>;

export type CardanoSignDep = {
    cardanoSign: CardanoSign;
};

export const createCardanoSign =
    (deps: CardanoSignDeps): CardanoSign =>
    async ({ networkSymbol, accountIndex, accountType, device }, params) => {
        const result = await withReadyDevice(device, 'signMessage', readyDevice =>
            deps.signCardanoMessage(networkSymbol, {
                ...params,
                device: readyDevice,
                accountIndex,
                accountType,
            }),
        );
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
