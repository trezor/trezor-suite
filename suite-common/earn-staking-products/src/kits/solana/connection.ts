import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { getSuiteVersion } from '@trezor/env-utils';
import solana from '@trezor/network-solana/runtime';
import type { Connection } from '@trezor/network-solana/types';

import { type SolanaKitBackendDeps, type SolanaRuntime } from './types';

export const loadSolanaRuntime = (): Promise<SolanaRuntime> => solana();

export const getSolanaStakingUserAgent = (): string => `Trezor Suite ${getSuiteVersion()}`;

export type GetSolanaConnectionParams = {
    account: StakingAccount;
    runtime: SolanaRuntime;
};

const getSolanaBackendUrl = async (
    account: StakingAccount,
    deps: SolanaKitBackendDeps,
): Promise<string> => {
    const connectedUrl = deps.getBlockchainUrl(account.symbol);

    if (connectedUrl !== undefined && connectedUrl !== '') {
        return connectedUrl;
    }

    const info = await deps.getTrezorBlockchain().getInfo({ coin: asCoinSymbol(account.symbol) });

    if (!info.success || info.payload.url === '') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable);
    }

    return info.payload.url;
};

// The RPC client the runtime builders read the chain through, on the backend the account is
// synced from.
export const getSolanaConnection = async (
    { account, runtime }: GetSolanaConnectionParams,
    deps: SolanaKitBackendDeps,
): Promise<Connection> => {
    const url = await getSolanaBackendUrl(account, deps);

    return runtime.selectSolanaConnection(url, getSolanaStakingUserAgent());
};
