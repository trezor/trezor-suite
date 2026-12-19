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
import { type SolanaKitBackendDeps, type SolanaRuntime } from './types';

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
const createRuntime = () =>
    ({
        selectSolanaConnection: mock<(url?: string, userAgent?: string) => typeof mockConnection>(
            () => mockConnection,
        ),
    }) as unknown as SolanaRuntime;

type CreateDepsParams = {
    connectedUrl: string | undefined;
    getInfo?: GetInfo;
};

const createDeps = ({ connectedUrl, getInfo }: CreateDepsParams) => {
    const blockchain = {
        getInfo:
            getInfo === undefined ? mockNotExpected<GetInfo>('getInfo') : mock<GetInfo>(getInfo),
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return {
        ...createMockDeps<SolanaKitBackendDeps>({
            getTrezorBlockchain: () => blockchain,
            getBlockchainUrl: () => connectedUrl,
        }),
        blockchain,
    };
};

describe('getSolanaStakingUserAgent', () => {
    it('names the suite and its version', () => {
        expect(getSolanaStakingUserAgent()).toBe(`Trezor Suite ${getSuiteVersion()}`);
    });
});

describe('getSolanaConnection', () => {
    it('opens the connection on the connected backend of the network with the suite user agent', async () => {
        const runtime = createRuntime();
        const deps = createDeps({ connectedUrl: BACKEND_URL });

        await expect(getSolanaConnection({ account, runtime }, deps)).resolves.toBe(mockConnection);

        expect(deps.getBlockchainUrl).toHaveBeenCalledWith('sol');
        expect(runtime.selectSolanaConnection).toHaveBeenCalledWith(
            BACKEND_URL,
            getSolanaStakingUserAgent(),
        );
    });

    it.each([undefined, ''])(
        'asks the blockchain client for the backend while the network is not connected (%p)',
        async connectedUrl => {
            const runtime = createRuntime();
            const deps = createDeps({
                connectedUrl,
                getInfo: () => Promise.resolve(serverInfo(BACKEND_URL)),
            });

            await expect(getSolanaConnection({ account, runtime }, deps)).resolves.toBe(
                mockConnection,
            );

            expect(deps.blockchain.getInfo).toHaveBeenCalledWith({ coin: 'sol' });
            expect(runtime.selectSolanaConnection).toHaveBeenCalledWith(
                BACKEND_URL,
                getSolanaStakingUserAgent(),
            );
        },
    );

    it.each<{ name: string; getInfo: GetInfo }>([
        { name: 'reports no URL', getInfo: () => Promise.resolve(serverInfo('')) },
        {
            name: 'cannot be reached',
            getInfo: () =>
                Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' })),
        },
    ])('refuses when the backend $name', async ({ getInfo }) => {
        const runtime = createRuntime();
        const deps = createDeps({ connectedUrl: '', getInfo });

        await expect(getSolanaConnection({ account, runtime }, deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable),
        );
        expect(runtime.selectSolanaConnection).not.toHaveBeenCalled();
    });
});
