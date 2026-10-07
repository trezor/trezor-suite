import { protobufManager } from '@trezor/protobuf';
import bitcoinProto from '@trezor/protobuf/src/definitions/messages-bitcoin_dict';
import commonProto from '@trezor/protobuf/src/definitions/messages-common_dict';
import managementProto from '@trezor/protobuf/src/definitions/messages-management_dict';
import optionsProto from '@trezor/protobuf/src/definitions/options_dict';

import { loadLegacyEthereumDefinitions } from './legacyEthereumMessages';

let isLoaded = false;

/**
 * Registers the protobuf messages the migration exchanges with the device. The shared
 * `protobufManager` starts empty and the bridge transport encodes through it, so this has to
 * run before the first device call. Only the Bitcoin, common and management messages are
 * loaded, together with the options they are declared with. The Ethereum messages come from the
 * legacy definitions built here, never from the shared module.
 */
export const loadProtobufDefinitions = () => {
    if (isLoaded) return;

    protobufManager.load([bitcoinProto, commonProto, managementProto, optionsProto]);
    loadLegacyEthereumDefinitions();
    isLoaded = true;
};
