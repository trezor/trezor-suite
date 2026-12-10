import { protobufManager } from '@trezor/protobuf';
import bitcoinProto from '@trezor/protobuf/src/definitions/messages-bitcoin_dict';
import bleProto from '@trezor/protobuf/src/definitions/messages-ble_dict';
import bootloaderProto from '@trezor/protobuf/src/definitions/messages-bootloader_dict';
import cardanoProto from '@trezor/protobuf/src/definitions/messages-cardano_dict';
import commonProto from '@trezor/protobuf/src/definitions/messages-common_dict';
import cryptoProto from '@trezor/protobuf/src/definitions/messages-crypto_dict';
import definitionsProto from '@trezor/protobuf/src/definitions/messages-definitions_dict';
import displayAddressProto from '@trezor/protobuf/src/definitions/messages-display_address_dict';
import ethereumEip712Proto from '@trezor/protobuf/src/definitions/messages-ethereum-eip712_dict';
import ethereumProto from '@trezor/protobuf/src/definitions/messages-ethereum_dict';
import evoluProto from '@trezor/protobuf/src/definitions/messages-evolu_dict';
import managementProto from '@trezor/protobuf/src/definitions/messages-management_dict';
import moneroProto from '@trezor/protobuf/src/definitions/messages-monero_dict';
import nostrProto from '@trezor/protobuf/src/definitions/messages-nostr_dict';
import rippleProto from '@trezor/protobuf/src/definitions/messages-ripple_dict';
import solanaProto from '@trezor/protobuf/src/definitions/messages-solana_dict';
import stellarProto from '@trezor/protobuf/src/definitions/messages-stellar_dict';
import telemetryProto from '@trezor/protobuf/src/definitions/messages-telemetry_dict';
import thpProto from '@trezor/protobuf/src/definitions/messages-thp_dict';
import tronProto from '@trezor/protobuf/src/definitions/messages-tron_dict';
import wardConnectProto from '@trezor/protobuf/src/definitions/messages-ward-connect_dict';
import wardProto from '@trezor/protobuf/src/definitions/messages-ward_dict';
import optionsProto from '@trezor/protobuf/src/definitions/options_dict';

const definitionModules = [
    bitcoinProto,
    bleProto,
    bootloaderProto,
    cardanoProto,
    commonProto,
    cryptoProto,
    definitionsProto,
    displayAddressProto,
    ethereumEip712Proto,
    ethereumProto,
    evoluProto,
    managementProto,
    moneroProto,
    nostrProto,
    rippleProto,
    solanaProto,
    stellarProto,
    telemetryProto,
    thpProto,
    tronProto,
    // WARD is two files, the shared types and its messages over this connection. A file left out
    // here still type-checks, but its messages fail to decode at runtime.
    wardProto,
    wardConnectProto,
    optionsProto,
];

let warmUp: Promise<void> | undefined;

const nextTask = () => new Promise<void>(resolve => setTimeout(resolve, 0));

// Loading only registers the definitions; their descriptors are built on first use.
// Warm them up one file per task so the ~15 ms total does not land in a single frame
// before the first call.
export const warmProtobufModules = () => {
    warmUp ??= (async () => {
        await nextTask();

        for (const fileName of protobufManager.listFiles()) {
            try {
                protobufManager.preload(fileName);
            } catch {
                // best effort: the same build runs, and throws, when the schema is used
            }
            await nextTask();
        }
    })();

    return warmUp;
};

export const loadProtobufModules = () => {
    protobufManager.load(definitionModules);
    void warmProtobufModules();

    return Promise.resolve();
};
