import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type CardanoSignatureFormat,
    type SignCardanoMessageDep,
} from '@trezor/network-cardano-suite-common';
import { type CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

export type CardanoSignParams = SignVerifyProps<CardanoNetworkSymbol> & {
    device: TrezorDevice | undefined;
    path: string;
    message: string;
    hex: boolean;
    format: CardanoSignatureFormat;
};

export type CardanoSignDeps = SignCardanoMessageDep & SignVerifyReporterDep;

export type CardanoSign = (
    params: CardanoSignParams,
) => ReturnType<SignCardanoMessageDep['signCardanoMessage']>;

export type CardanoSignDep = {
    cardanoSign: CardanoSign;
};

export const createCardanoSign =
    (deps: CardanoSignDeps): CardanoSign =>
    async ({ networkSymbol, account, device, path, message, hex, format }) => {
        const readyDevice = getReadyDevice(device, 'signMessage');
        const result = readyDevice.success
            ? await deps.signCardanoMessage(networkSymbol, {
                  device: readyDevice.payload,
                  accountIndex: account.index,
                  accountType: account.accountType,
                  path,
                  message,
                  hex,
                  format,
              })
            : readyDevice;
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

        return result;
    };
