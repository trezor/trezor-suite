import {
    type DeviceIdentity,
    type GetTrezorConnectDep,
    asCoinSymbol,
} from '@trezor/connect-common';
import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import {
    type VerifyError,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

export type VerifyBitcoinMessageDeps = GetTrezorConnectDep<'verifyMessage'>;

export type BitcoinVerifyParams = {
    address: string;
    message: string;
    signature: string;
    hex: boolean;
};

export type VerifyBitcoinMessageParams = BitcoinVerifyParams & {
    device: DeviceIdentity;
};

export type BitcoinVerifyResult = Result<void, VerifyError>;

export type VerifyBitcoinMessage = (
    networkSymbol: BitcoinNetworkSymbol,
    params: VerifyBitcoinMessageParams,
) => Promise<BitcoinVerifyResult>;

export type VerifyBitcoinMessageDep = {
    verifyBitcoinMessage: VerifyBitcoinMessage;
};

export const createVerifyBitcoinMessage =
    (deps: VerifyBitcoinMessageDeps): VerifyBitcoinMessage =>
    async (networkSymbol, { device, address, message, signature, hex }) => {
        const response = await deps.getTrezorConnect().verifyMessage({
            device,
            address,
            coin: asCoinSymbol(networkSymbol),
            message,
            signature,
            hex,
        });

        return response.success ? ok() : err(connectErrorToSignVerifyError(response.error));
    };

export const injectVerifyBitcoinMessage = (services: any): VerifyBitcoinMessageDep => ({
    verifyBitcoinMessage: services.verifyBitcoinMessage,
});
