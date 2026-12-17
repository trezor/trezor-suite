/*
 * messages to UI that require a UI_RESPONSE
 */
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { createTypeGuardByType } from '@trezor/type-utils';

import type { DeviceThpPairingPayload } from './device';
import type { DiscoveryAccountInfoParams } from '../types/api/account/discoverAccounts';
import type { BitcoinNetworkInfo } from '../types/coinInfo';
import type { Device } from '../types/device';
import type { FeeLevel } from '../types/fees';

export const UI_REQUEST = 'UI_REQUEST';
export const UI_REQUESTS = {
    REQUEST_CONFIRMATION: 'ui-request_confirmation', // -> RECEIVE_CONFIRMATION
    REQUEST_PIN: 'ui-request_pin', // -> RECEIVE_PIN
    REQUEST_PASSPHRASE: 'ui-request_passphrase', // -> RECEIVE_PASSPHRASE
    REQUEST_THP_PAIRING_TAG: 'ui-request_thp_pairing_tag', // -> RECEIVE_THP_PAIRING_TAG
    REQUEST_FEE: 'ui-request_fee', // sent within Trezor Suite only, by its sendTransaction popup flow
    REQUEST_WORD: 'ui-request_word', // -> RECEIVE_WORD
    REQUEST_DISCOVERY_ACCOUNT_INFO: 'ui-request_discovery_account_info', // -> RECEIVE_DISCOVERY_ACCOUNT_INFO
    REQUEST_SOLANA_BLOCKHASH: 'ui-request_solana_blockhash', // -> RECEIVE_SOLANA_BLOCKHASH
} as const;

export type UiRequestDeviceAction =
    | {
          type: typeof UI_REQUESTS.REQUEST_PIN;
          payload: {
              device: Device;
              type?: PROTO.PinMatrixRequestType;
          };
      }
    | {
          type: typeof UI_REQUESTS.REQUEST_WORD;
          payload: {
              device: Device;
              type: PROTO.WordRequestType;
          };
      }
    | {
          type: typeof UI_REQUESTS.REQUEST_PASSPHRASE;
          payload: {
              device: Device;
              type?: never;
          };
      };

export interface UiRequestThpPairing {
    type: typeof UI_REQUESTS.REQUEST_THP_PAIRING_TAG;
    payload: DeviceThpPairingPayload & {
        device: Device;
    };
}

export interface UiRequestConfirmation {
    type: typeof UI_REQUESTS.REQUEST_CONFIRMATION;
    payload: {
        view: 'thp-pairing-start' | 'thp-pairing-failed' | 'no-backup';
    };
}

export interface UiRequestSelectFee {
    type: typeof UI_REQUESTS.REQUEST_FEE;
    payload: {
        coinInfo: BitcoinNetworkInfo;
        feeLevels: FeeLevel[];
        blockTime: number;
    };
}

export interface UiRequestDiscoveryAccountInfo {
    type: typeof UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO;
    payload: DiscoveryAccountInfoParams;
}

/**
 * Sent by solanaSignTransaction called with `replaceBlockhash` once the user has reviewed the
 * transaction on the device. The caller answers with `UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH`.
 */
export interface UiRequestSolanaBlockhash {
    type: typeof UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH;
    payload: {
        device: Device;
    };
}

export type UiRequestEvent = (
    | UiRequestDeviceAction
    | UiRequestConfirmation
    | UiRequestSelectFee
    | UiRequestThpPairing
    | UiRequestDiscoveryAccountInfo
    | UiRequestSolanaBlockhash
) & { requestId: string };

export const isUiRequestOfType = createTypeGuardByType<UiRequestEvent>();

export type UiRequestMessage = UiRequestEvent & {
    event: typeof UI_REQUEST;
    callId?: string; // callId is added by connect core/index when the event is emitted, see createSendCoreMessageWithCallId
};

export const createUiRequestMessage = <T extends UiRequestEvent['type']>(
    type: T,
    payload: Extract<UiRequestEvent, { type: T }>['payload'],
    options: { requestId: string },
) =>
    ({
        event: UI_REQUEST,
        type,
        payload,
        requestId: options.requestId,
    }) as Extract<UiRequestMessage, { type: T }>;
