import { protobufManager } from '@trezor/protobuf';
import * as bitcoinProto from '@trezor/protobuf/src/definitions/messages-bitcoin_pb';
import * as bleProto from '@trezor/protobuf/src/definitions/messages-ble_pb';
import * as bootloaderProto from '@trezor/protobuf/src/definitions/messages-bootloader_pb';
import * as cardanoProto from '@trezor/protobuf/src/definitions/messages-cardano_pb';
import * as commonProto from '@trezor/protobuf/src/definitions/messages-common_pb';
import * as cryptoProto from '@trezor/protobuf/src/definitions/messages-crypto_pb';
import * as definitionsProto from '@trezor/protobuf/src/definitions/messages-definitions_pb';
import * as displayAddressProto from '@trezor/protobuf/src/definitions/messages-display_address_pb';
import * as ethereumEip712Proto from '@trezor/protobuf/src/definitions/messages-ethereum-eip712_pb';
import * as ethereumProto from '@trezor/protobuf/src/definitions/messages-ethereum_pb';
import * as evoluProto from '@trezor/protobuf/src/definitions/messages-evolu_pb';
import * as managementProto from '@trezor/protobuf/src/definitions/messages-management_pb';
import * as moneroProto from '@trezor/protobuf/src/definitions/messages-monero_pb';
import * as nostrProto from '@trezor/protobuf/src/definitions/messages-nostr_pb';
import * as rippleProto from '@trezor/protobuf/src/definitions/messages-ripple_pb';
import * as solanaProto from '@trezor/protobuf/src/definitions/messages-solana_pb';
import * as stellarProto from '@trezor/protobuf/src/definitions/messages-stellar_pb';
import * as telemetryProto from '@trezor/protobuf/src/definitions/messages-telemetry_pb';
import * as thpProto from '@trezor/protobuf/src/definitions/messages-thp_pb';
import * as tronProto from '@trezor/protobuf/src/definitions/messages-tron_pb';
import * as wardConnectProto from '@trezor/protobuf/src/definitions/messages-ward-connect_pb';
import * as wardProto from '@trezor/protobuf/src/definitions/messages-ward_pb';
import * as messagesProto from '@trezor/protobuf/src/definitions/messages_pb';
import * as optionsProto from '@trezor/protobuf/src/definitions/options_pb';

export const loadProtobufModules = () => {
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
        wardProto,
        // WARD IS TWO FILES, and both are needed: the shared types are in `messages-ward`, the
        // messages of WARD over this connection (`WardLeafAck`, `WardEntryRequest`) in
        // `messages-ward-connect`. A file left out here type-checks perfectly and then fails to
        // decode at runtime, because the types come from the definitions and the DESCRIPTORS come
        // from this list.
        wardConnectProto,
        messagesProto,
        optionsProto,
    ];

    protobufManager.load(definitionModules);

    return Promise.resolve();
};
