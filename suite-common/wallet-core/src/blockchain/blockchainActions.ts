import { createAction } from '@reduxjs/toolkit';

import type { AccountKey, CustomBackend } from '@suite-common/wallet-types';
import type { ServerInfo } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import type { TimerId } from '@trezor/type-utils';

export const BLOCKCHAIN_MODULE_PREFIX = '@common/wallet-core/blockchain';

const connected = createAction(
    `${BLOCKCHAIN_MODULE_PREFIX}/connected`,
    (payload: NetworkSymbol) => ({
        payload,
    }),
);

const synced = createAction(
    `${BLOCKCHAIN_MODULE_PREFIX}/synced`,
    (payload: { symbol: NetworkSymbol; timeout?: TimerId }) => ({
        payload,
    }),
);

export type SetBackendPayload =
    CustomBackend | { symbol: NetworkSymbol; type: 'default'; urls?: unknown };
const setBackend = createAction(
    `${BLOCKCHAIN_MODULE_PREFIX}/setBackend`,
    (payload: SetBackendPayload) => ({
        payload,
    }),
);

const setBackendGapLimit = createAction(
    `${BLOCKCHAIN_MODULE_PREFIX}/setBackendGapLimit`,
    (payload: { symbol: NetworkSymbol; gapLimit: number | undefined }) => ({ payload }),
);

const setCardanoProtocolParameters = createAction(
    `${BLOCKCHAIN_MODULE_PREFIX}/setCardanoProtocolParameters`,
    (payload: { symbol: NetworkSymbol } & Pick<ServerInfo, 'cardanoProtocolParameters'>) => ({
        payload,
    }),
);

const setWatchedAccount = createAction(
    `${BLOCKCHAIN_MODULE_PREFIX}/setWatchedAccount`,
    (payload: { symbol: NetworkSymbol; accountKey: AccountKey | undefined }) => ({ payload }),
);

export const blockchainActions = {
    setBackend,
    setBackendGapLimit,
    setCardanoProtocolParameters,
    connected,
    synced,
    setWatchedAccount,
};
