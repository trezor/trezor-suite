import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type CardanoSignParams,
    type CardanoSignResult,
    type SignCardanoMessageDep,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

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
        const readyDeviceResult = getReadyDevice(device, 'signMessage');
        const result = readyDeviceResult.success
            ? await deps.signCardanoMessage(networkSymbol, {
                  ...params,
                  device: readyDeviceResult.payload,
                  accountIndex: account.index,
                  accountType: account.accountType,
              })
            : readyDeviceResult;
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
