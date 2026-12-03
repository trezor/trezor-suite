import { type DeviceIdentity, type GetTrezorConnectDep } from '@trezor/connect-common';
import type { CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import {
    type AccountType,
    type SignVerifyError,
    type SignVerifyReporterDep,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { type Result, err, exhaustive, ok } from '@trezor/type-utils';

import {
    getAddressParameters,
    getDerivationType,
    getNetworkId,
    getProtocolMagic,
    getStakingPath,
} from '../cardanoAddressParameters';
import { type CardanoSignatureFormat } from './cardanoSignatureFormats';

export type CardanoSignContext = {
    networkSymbol: NetworkSymbol & CardanoNetworkSymbol;
    accountIndex: number;
    accountType: AccountType;
    device: DeviceIdentity;
};

export type CardanoSignParams = {
    /** The account's staking path signs with its stake address, any other path with its address. */
    path: string;
    message: string;
    hex: boolean;
    format: CardanoSignatureFormat;
};

export type CardanoSignedMessage = {
    signature: string;
    pubKey: string;
    address: string;
};

export type CardanoSignResult = Result<CardanoSignedMessage, SignVerifyError>;

export type CardanoSignDeps = GetTrezorConnectDep<'cardanoSignMessage'> & SignVerifyReporterDep;

export type CardanoSign = (
    context: CardanoSignContext,
    params: CardanoSignParams,
) => Promise<CardanoSignResult>;

export type CardanoSignDep = {
    cardanoSign: CardanoSign;
};

const getCardanoAddressParameters = (accountIndex: number, path: string) => {
    const stakingPath = getStakingPath({ index: accountIndex });

    return path === stakingPath
        ? { addressType: PROTO.CardanoAddressType.REWARD, stakingPath }
        : getAddressParameters({ index: accountIndex }, path);
};

const getPublicKey = (
    format: CardanoSignatureFormat,
    keys: { pubKey: string; coseKey: string },
): string => {
    switch (format) {
        case 'raw':
            return keys.pubKey;
        case 'cose':
            return keys.coseKey;
        default:
            return exhaustive(format);
    }
};

export const createCardanoSign =
    (deps: CardanoSignDeps): CardanoSign =>
    async (
        { networkSymbol, accountIndex, accountType, device },
        { path, message, hex, format },
    ) => {
        const response = await deps.getTrezorConnect().cardanoSignMessage({
            device,
            path,
            payload: hex ? message : Buffer.from(message, 'utf8').toString('hex'),
            addressParameters: getCardanoAddressParameters(accountIndex, path),
            protocolMagic: getProtocolMagic(networkSymbol),
            networkId: getNetworkId(),
            derivationType: getDerivationType(accountType),
        });
        const result: CardanoSignResult = response.success
            ? ok({
                  signature: response.payload.coseSignature,
                  pubKey: getPublicKey(format, response.payload),
                  address: response.payload.headers.protected.address,
              })
            : err(connectErrorToSignVerifyError(response.error));
        deps.signVerifyReporter.reportSign({ networkSymbol, hex }, result);

        return result;
    };
