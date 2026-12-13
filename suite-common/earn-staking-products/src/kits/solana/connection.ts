import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { getSuiteVersion } from '@trezor/env-utils';
import solana from '@trezor/network-solana/runtime';
import type { Connection } from '@trezor/network-solana/types';

import { type SolanaKitBlockchainDep, type SolanaRuntime } from './types';

export const loadSolanaRuntime = (): Promise<SolanaRuntime> => solana();

export const getSolanaStakingUserAgent = (): string => `Trezor Suite ${getSuiteVersion()}`;

export type GetSolanaConnectionParams = {
    account: StakingAccount;
    runtime: SolanaRuntime;
};

// The RPC client the runtime builders read the chain through, on the backend the account is
// synced from: the one the blockchain client holds for the network.
export const getSolanaConnection = async (
    { account, runtime }: GetSolanaConnectionParams,
    deps: SolanaKitBlockchainDep,
): Promise<Connection> => {
    const info = await deps.getTrezorBlockchain().getInfo({ coin: asCoinSymbol(account.symbol) });

    if (!info.success || info.payload.url === '') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable);
    }

    return runtime.selectSolanaConnection(info.payload.url, getSolanaStakingUserAgent());
};
