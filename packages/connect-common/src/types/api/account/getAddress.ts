import { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import { CoinSymbolParam } from '../../coinInfo';
import type { Address as AddressShared, BundleableMethod } from '../../params';
import { GetAddress as GetAddressShared } from '../../params';

export type GetAddress = Static<typeof GetAddress>;
export const GetAddress = Type.Composite([
    GetAddressShared,
    Type.Object({
        coin: Type.Optional(CoinSymbolParam()),
        crossChain: Type.Optional(Type.Boolean()),
        multisig: Type.Optional(PROTO.MultisigRedeemScriptType),
        scriptType: Type.Optional(PROTO.InternalInputScriptType),
        unlockPath: Type.Optional(PROTO.UnlockPath),
        /**
         * Ask the device to attest the address: it signs the address with the wallet's contact
         * identity key, without a screen of its own. Needs experimental features on the device, and
         * only a single-sig receive address of a Bitcoin testnet (Testnet, Regtest, Signet) is
         * attested. The response's `contact` carries the identity's x-only `pubkey` and the
         * BIP-340 `signature`, both hex.
         */
        contactAttestation: Type.Optional(Type.Boolean()),
    }),
]);

type Address = AddressShared & PROTO.Address;

export declare const getAddress: BundleableMethod<GetAddress, Address>;
