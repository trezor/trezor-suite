import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { getSuiteVersion } from '@trezor/env-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { getSolanaConnection, getSolanaStakingUserAgent } from './connection';
import { type SolanaKitBlockchainDep, type SolanaRuntime } from './types';

type GetInfo = TrezorBlockchainApi['getInfo'];

const BACKEND_URL = 'https://sol1.trezor.io/';

const account = mockStakingAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi',
    misc: {},
});

const mockConnection = { kind: 'connection' };

const serverInfo = (url: string): Awaited<ReturnType<GetInfo>> =>
    ok({
        url,
        name: 'Solana',
        shortcut: 'sol',
        testnet: false,
        version: '1',
        decimals: 9,
        blockHeight: 1_000_000,
        blockHash: 'hash',
        network: 'mainnet-beta',
    });

// The runtime is reduced to the one factory the connection calls; its RPC client is a generic
// proxy no object literal can satisfy, so the stand-in is asserted into the runtime's type.
const mockRuntime = {
    selectSolanaConnection: mock<(url?: string, userAgent?: string) => typeof mockConnection>(
        () => mockConnection,
    ),
} as unknown as SolanaRuntime;

const createDeps = (getInfo: GetInfo) => {
    const blockchain = {
        getInfo: mock<GetInfo>(getInfo),
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return {
        ...createMockDeps<SolanaKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

describe('getSolanaStakingUserAgent', () => {
    it('names the suite and its version', () => {
        expect(getSolanaStakingUserAgent()).toBe(`Trezor Suite ${getSuiteVersion()}`);
    });
});

describe('getSolanaConnection', () => {
    it('opens the connection on the backend of the network with the suite user agent', async () => {
        const deps = createDeps(() => Promise.resolve(serverInfo(BACKEND_URL)));

        await expect(getSolanaConnection({ account, runtime: mockRuntime }, deps)).resolves.toBe(
            mockConnection,
        );

        expect(deps.blockchain.getInfo).toHaveBeenCalledWith({ coin: 'sol' });
        expect(mockRuntime.selectSolanaConnection).toHaveBeenCalledWith(
            BACKEND_URL,
            getSolanaStakingUserAgent(),
        );
    });

    it('refuses when the backend reports no URL', async () => {
        const deps = createDeps(() => Promise.resolve(serverInfo('')));

        await expect(getSolanaConnection({ account, runtime: mockRuntime }, deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable),
        );
    });

    it('refuses when the backend cannot be reached', async () => {
        const deps = createDeps(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' })),
        );

        await expect(getSolanaConnection({ account, runtime: mockRuntime }, deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable),
        );
    });
});
