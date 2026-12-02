import { type SignVerifyReporterDep, withReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type CardanoSignParams,
    type CardanoSignResult,
    type SignCardanoMessageDep,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-native-types';

export type CardanoSignContext = SignVerifyProps<CardanoNetworkSymbol> & {
    device: TrezorDevice | undefined;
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
    async ({ networkSymbol, account, device }, params) => {
        const result = await withReadyDevice(device, 'signMessage', readyDevice =>
            deps.signCardanoMessage(networkSymbol, {
                ...params,
                device: readyDevice,
                accountIndex: account.index,
                accountType: account.accountType,
            }),
        );
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
