import {
    type DeviceIdentity,
    type GetTrezorConnectDep,
    asCoinSymbol,
} from '@trezor/connect-common';
import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import {
    type SignError,
    type SignedMessage,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { toBitcoinSignatureFormat } from './bitcoinSignatureFormats';

export type SignBitcoinMessageDeps = GetTrezorConnectDep<'signMessage'>;

export type BitcoinSignParams = {
    path: string;
    message: string;
    hex: boolean;
    format?: string;
};

export type SignBitcoinMessageParams = BitcoinSignParams & {
    device: DeviceIdentity;
};

export type BitcoinSignResult = Result<SignedMessage, SignError>;

export type SignBitcoinMessage = (
    networkSymbol: BitcoinNetworkSymbol,
    params: SignBitcoinMessageParams,
) => Promise<BitcoinSignResult>;

export type SignBitcoinMessageDep = {
    signBitcoinMessage: SignBitcoinMessage;
};

export const createSignBitcoinMessage =
    (deps: SignBitcoinMessageDeps): SignBitcoinMessage =>
    async (networkSymbol, { device, path, message, hex, format }) => {
        const signatureFormat = toBitcoinSignatureFormat(format);

        if (!signatureFormat.success) {
            return signatureFormat;
        }

        const response = await deps.getTrezorConnect().signMessage({
            device,
            path,
            coin: asCoinSymbol(networkSymbol),
            message,
            hex,
            no_script_type: signatureFormat.payload === 'electrum',
        });

        return response.success
            ? ok(response.payload)
            : err(connectErrorToSignVerifyError(response.error));
    };

export const injectSignBitcoinMessage = (services: any): SignBitcoinMessageDep => ({
    signBitcoinMessage: services.signBitcoinMessage,
});
