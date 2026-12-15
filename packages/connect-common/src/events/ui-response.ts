import type { ThpPairingMethod } from '@trezor/protocol';
import type { Err, Ok } from '@trezor/type-utils';

import { type UI_REQUEST } from './ui-request';
import type { SerializedError } from '../constants/errors';
import type { AccountInfo } from '../types/account';
import type { LocalFirmwares } from '../types/settings';

/*
 * messages from UI sent by popup or using .uiResponse method
 */

export const UI_RESPONSE = {
    RECEIVE_CONFIRMATION: 'ui-receive_confirmation',
    RECEIVE_FIRMWARE: 'ui-receive_firmware',
    RECEIVE_PIN: 'ui-receive_pin',
    RECEIVE_PASSPHRASE: 'ui-receive_passphrase',
    RECEIVE_THP_PAIRING_TAG: 'ui-receive_thp_pairing_tag',
    RECEIVE_WORD: 'ui-receive_word',
    RECEIVE_DISCOVERY_ACCOUNT_INFO: 'ui-receive_discovery_account_info',
    RECEIVE_SOLANA_BLOCKHASH: 'ui-receive_solana_blockhash',
} as const;

export interface UiResponseConfirmation {
    type: typeof UI_RESPONSE.RECEIVE_CONFIRMATION;
    payload: boolean;
    requestId?: string;
}

export interface UiResponseFirmwares {
    type: typeof UI_RESPONSE.RECEIVE_FIRMWARE;
    payload: LocalFirmwares;
}

export interface UiResponsePin {
    type: typeof UI_RESPONSE.RECEIVE_PIN;
    payload: string;
    requestId?: string;
}

export interface UiResponseWord {
    type: typeof UI_RESPONSE.RECEIVE_WORD;
    payload: string;
    requestId?: string;
}

export interface UiResponsePassphrase {
    type: typeof UI_RESPONSE.RECEIVE_PASSPHRASE;
    payload: {
        value: string;
        passphraseOnDevice?: boolean;
        save?: boolean;
    };
    requestId?: string;
}

export interface UiResponseThpPairingTag {
    type: typeof UI_RESPONSE.RECEIVE_THP_PAIRING_TAG;
    payload:
        | {
              tag: string;
          }
        | {
              selectedMethod: ThpPairingMethod | keyof typeof ThpPairingMethod;
          };
    requestId?: string;
}

export interface UiResponseDiscoveryAccountInfo {
    type: typeof UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO;
    /** Response of the getAccountInfo call asked for by `UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO`. */
    payload: Ok<AccountInfo> | Err<SerializedError>;
    requestId: string;
}

export interface UiResponseSolanaBlockhash {
    type: typeof UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH;
    /**
     * A recent base58 blockhash, as `getLatestBlockhash` returns it, asked for by
     * `UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH`. An error cancels the signing.
     */
    payload: Ok<{ blockhash: string }> | Err<SerializedError>;
    requestId: string;
}

export type UiResponseEvent =
    | UiResponseConfirmation
    | UiResponsePin
    | UiResponseWord
    | UiResponsePassphrase
    | UiResponseThpPairingTag
    | UiResponseFirmwares
    | UiResponseDiscoveryAccountInfo
    | UiResponseSolanaBlockhash;

export type UiResponseMessage = UiResponseEvent & { event: typeof UI_REQUEST; requestId?: string };
