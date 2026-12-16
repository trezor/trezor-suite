import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingPendingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { err, ok } from '@trezor/type-utils';

import { type PushStakingTransactionDep, pushStakingTransaction } from './pushStakingTransaction';

const TXID = '0x9f1c5d4c2a4e3f7b6c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d';
const SERIALIZED_TX = '0x02f8700180843b9aca00850430e23400';

const account = mockStakingAccount();
const pendingTransaction = mockStakingPendingTransaction();

type PushTransaction = TrezorBlockchainApi['pushTransaction'];

const refused = (message: string): Awaited<ReturnType<PushTransaction>> =>
    err({ code: 'Failure_UnknownCode', message });

const createDeps = (
    pushTransaction: PushTransaction = () => Promise.resolve(ok({ txid: TXID })),
) => {
    const blockchain = { pushTransaction: mock<PushTransaction>(pushTransaction) };

    return {
        ...createMockDeps<PushStakingTransactionDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const push = (
    deps = createDeps(),
    overrides: Partial<Parameters<typeof pushStakingTransaction>[0]> = {},
) =>
    pushStakingTransaction(
        {
            account,
            serializedTx: SERIALIZED_TX,
            identity: account.deviceState,
            isMevProtectionEnabled: true,
            getPendingTransaction: () => pendingTransaction,
            ...overrides,
        },
        deps,
    );

describe('pushStakingTransaction', () => {
    it('pushes the signed transaction and returns its txid with the placeholder', async () => {
        const deps = createDeps();

        await expect(push(deps)).resolves.toEqual({ txid: TXID, pendingTransaction });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: SERIALIZED_TX,
            coin: 'eth',
            identity: account.deviceState,
            disableAlternativeRPC: false,
        });
    });

    it('pushes without an identity when the network sends none, and off the relay without MEV', async () => {
        const deps = createDeps();

        await push(deps, { identity: undefined, isMevProtectionEnabled: false });

        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: SERIALIZED_TX,
            coin: 'eth',
            disableAlternativeRPC: true,
        });
    });

    it('still returns the txid when the placeholder cannot be built', async () => {
        const result = await push(createDeps(), {
            getPendingTransaction: () => {
                throw new Error('unbuildable');
            },
        });

        expect(result).toEqual({ txid: TXID, pendingTransaction: null });
    });

    it('fails with the backend code when the kit does not recognise the refusal', async () => {
        await expect(
            push(
                createDeps(() => Promise.resolve(refused('timeout'))),
                {
                    resolveFailure: () => null,
                },
            ),
        ).rejects.toEqual(new StakingAdapterError('Failure_UnknownCode'));
    });

    it('fails with the code the kit maps the refusal to', async () => {
        const resolveFailure = mock(() => ({ code: STAKING_PRODUCT_ERROR_CODES.nonceTooLow }));

        await expect(
            push(
                createDeps(() => Promise.resolve(refused('nonce too low'))),
                { resolveFailure },
            ),
        ).rejects.toEqual(new StakingAdapterError('nonce-too-low'));
        expect(resolveFailure).toHaveBeenCalledWith({
            code: 'Failure_UnknownCode',
            message: 'nonce too low',
        });
    });

    it('succeeds under the txid the kit recovers when the node already holds the transaction', async () => {
        const result = await push(
            createDeps(() => Promise.resolve(refused('already known'))),
            {
                resolveFailure: () => ({ txid: TXID }),
            },
        );

        expect(result).toEqual({ txid: TXID, pendingTransaction });
    });

    it('fails as a stale account when the kit says these bytes can never land', async () => {
        await expect(
            push(
                createDeps(() => Promise.resolve(refused('blockhash expired'))),
                {
                    resolveFailure: () => ({
                        code: STAKING_PRODUCT_ERROR_CODES.transactionExpired,
                        isAccountStale: true,
                    }),
                },
            ),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.transactionExpired,
            isAccountStale: true,
        });
    });
});
