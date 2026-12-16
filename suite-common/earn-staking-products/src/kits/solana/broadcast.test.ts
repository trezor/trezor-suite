import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { ERRORS } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_PUSH_ERROR_CODES } from '@trezor/network-solana/constants';
import { err, ok } from '@trezor/type-utils';

import { broadcastSolanaTransaction } from './broadcast';
import { type SolanaKitBlockchainDep, solanaUnsignedTxSchema } from './types';

type PushTransaction = TrezorBlockchainApi['pushTransaction'];

const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';

const account = mockStakingAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: DESCRIPTOR,
    misc: {},
});

const unsignedTx = solanaUnsignedTxSchema.parse({
    fee: { feePerUnit: '150000', feeLimit: '250000' },
    meta: {
        deviceAmountLamports: '1002282880',
        feeLamports: '42500',
        rentLamports: '2282880',
        feeIncludingRentLamports: '2325380',
        hasSplitInstruction: false,
        lastValidBlockHeight: 1_000_000,
        sourceStakeAccounts: [],
    },
});

const composedStep = mockComposedStakingStep({ unsignedTx });
// Signed on a blockhash 400 blocks newer than the composed one, as after a slow review.
const signedStep = mockSignedStakingStep({
    serializedTx: 'signed-transaction',
    signedPayload: { lastValidBlockHeight: 1_000_400, signature: 'signature-of-the-bytes' },
});

const ownInput = {
    n: 0,
    addresses: [DESCRIPTOR],
    isAddress: true,
    isOwn: true,
    isAccountOwned: true,
};

// The connect error code type lists no blockchain-link codes, which the backend forwards all the same.
const refused = (code: string) =>
    Promise.resolve(err({ code: code as ERRORS.ErrorCode, message: 'refused' }));

const createDeps = (
    pushTransaction: PushTransaction = () => Promise.resolve(ok({ txid: 'solanaTxid' })),
) => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        pushTransaction: mock<PushTransaction>(pushTransaction),
    };

    return {
        ...createMockDeps<SolanaKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const broadcast = (
    overrides: Partial<Parameters<typeof broadcastSolanaTransaction>[0]> = {},
    deps = createDeps(),
) =>
    broadcastSolanaTransaction(
        {
            account,
            composedStep,
            signedStep,
            isMevProtectionEnabled: true,
            stakeOperation: 'stake',
            ...overrides,
        },
        deps,
    );

describe('broadcastSolanaTransaction', () => {
    it('pushes the signed transaction through the relay when MEV protection is on', async () => {
        const deps = createDeps();

        await expect(broadcast({}, deps)).resolves.toMatchObject({ txid: 'solanaTxid' });

        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: 'signed-transaction',
            coin: 'sol',
            disableAlternativeRPC: false,
        });
    });

    it('pushes to the backend alone when MEV protection is off', async () => {
        const deps = createDeps();

        await broadcast({ isMevProtectionEnabled: false }, deps);

        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ disableAlternativeRPC: true }),
        );
    });

    it('returns the placeholder of a stake, which leaves with its rent and fee', async () => {
        const { pendingTransaction } = await broadcast();

        expect(pendingTransaction).toEqual({
            type: 'sent',
            amount: '1002325380',
            fee: '42500',
            targets: [],
            tokens: [],
            internalTransfers: [],
            solanaSpecific: {
                status: 'pending',
                stakeOperation: { type: 'stake', amount: '1002282880' },
            },
            details: { vin: [ownInput], vout: [], size: 0, totalInput: '0', totalOutput: '0' },
            deadline: 1_000_550,
        });
    });

    it('expires the placeholder with the blockhash the transaction was signed on', async () => {
        const { pendingTransaction } = await broadcast();

        // The signed build's last valid height, plus the validity the stored height runs ahead by.
        expect(pendingTransaction?.deadline).toBe(1_000_400 + 150);
    });

    it('returns the placeholder of an unstake, which moves nothing yet', async () => {
        const { pendingTransaction } = await broadcast({ stakeOperation: 'unstake' });

        expect(pendingTransaction).toMatchObject({
            amount: '0',
            fee: '42500',
            internalTransfers: [],
            solanaSpecific: {
                status: 'pending',
                stakeOperation: { type: 'unstake', amount: '1002282880' },
            },
        });
    });

    it('returns the placeholder of a withdrawal, which shows what returns to the account', async () => {
        const { pendingTransaction } = await broadcast({ stakeOperation: 'claim' });

        expect(pendingTransaction).toMatchObject({
            amount: '0',
            internalTransfers: [{ type: 'recv', from: '', to: DESCRIPTOR, amount: '1002282880' }],
            solanaSpecific: {
                status: 'pending',
                stakeOperation: { type: 'claim', amount: '1002282880' },
            },
        });
    });

    it('refuses a failed push with the backend code', async () => {
        const deps = createDeps(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'rejected' })),
        );

        await expect(broadcast({}, deps)).rejects.toThrow(
            new StakingAdapterError('Failure_UnknownCode'),
        );
    });

    it('broadcasts a transaction the node accepted but could not confirm, with its placeholder', async () => {
        const deps = createDeps(() => refused(SOLANA_PUSH_ERROR_CODES.confirmationUnknown));

        await expect(broadcast({}, deps)).resolves.toMatchObject({
            txid: 'signature-of-the-bytes',
            pendingTransaction: { deadline: 1_000_550 },
        });
    });

    it.each([
        {
            pushCode: SOLANA_PUSH_ERROR_CODES.blockhashExpired,
            code: STAKING_PRODUCT_ERROR_CODES.transactionExpired,
            isAccountStale: true,
        },
        {
            pushCode: SOLANA_PUSH_ERROR_CODES.transactionFailed,
            code: STAKING_PRODUCT_ERROR_CODES.transactionFailed,
            isAccountStale: true,
        },
        {
            pushCode: SOLANA_PUSH_ERROR_CODES.connectionLost,
            code: STAKING_PRODUCT_ERROR_CODES.backendUnavailable,
            isAccountStale: false,
        },
    ])(
        'refuses a push failed with $pushCode with $code, stale $isAccountStale',
        async ({ pushCode, code, isAccountStale }) => {
            const deps = createDeps(() => refused(pushCode));

            await expect(broadcast({}, deps)).rejects.toMatchObject({
                name: 'StakingAdapterError',
                code,
                isAccountStale,
            });
        },
    );

    it.each([
        {
            name: 'composed step',
            overrides: { composedStep: mockComposedStakingStep({ unsignedTx: null }) },
        },
        {
            name: 'signed payload',
            overrides: {
                signedStep: mockSignedStakingStep({ serializedTx: 'signed-transaction' }),
            },
        },
    ])(
        'still pushes a signed step whose placeholder cannot be built from its $name, without one',
        async ({ overrides }) => {
            const deps = createDeps();

            await expect(broadcast(overrides, deps)).resolves.toEqual({
                txid: 'solanaTxid',
                pendingTransaction: null,
            });
            expect(deps.blockchain.pushTransaction).toHaveBeenCalled();
        },
    );
});
