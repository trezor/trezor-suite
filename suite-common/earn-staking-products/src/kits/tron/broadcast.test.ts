import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingFinalFeeLevel,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { buildFreezeBalanceV2Contract } from '@trezor/network-tron-suite-common';
import { err, ok } from '@trezor/type-utils';

import { type BroadcastTronContractParams, broadcastTronContract } from './broadcast';
import { type TronKitBlockchainDep, tronUnsignedTxSchema } from './types';

type PushTransaction = TrezorBlockchainApi['pushTransaction'];

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const TXID = 'd28132bf655fb2f82f70d1d3a946cf994f40c4d129ac634dc2cef422b77678ff';
const OTHER_TXID = 'b'.repeat(64);
const SERIALIZED_TX = '0a027c40signed';
const STAKE_AMOUNT = stakingAmountSchema.parse('100000000');

const account = mockStakingAccount({
    symbol: asNetworkSymbol('trx'),
    descriptor: DESCRIPTOR,
    path: "m/44'/195'/0'/0/0",
    misc: {},
});

const contract = buildFreezeBalanceV2Contract({
    ownerHex: OWNER_HEX,
    balance: 100_000_000,
    resourceType: 'bandwidth',
});

const toComposedStep = (fee: string) =>
    mockComposedStakingStep({
        feeLevels: {
            normal: mockStakingFinalFeeLevel({
                fee: stakingAmountSchema.parse(fee),
                totalSpent: stakingAmountSchema.parse(fee),
            }),
        },
        unsignedTx: tronUnsignedTxSchema.parse({ contract, bandwidth: 282 }),
    });

const signedStep = mockSignedStakingStep({
    serializedTx: SERIALIZED_TX,
    details: { kind: 'tron', txid: TXID },
});

const tronSpecific = {
    contractType: 'FreezeBalanceV2Contract',
    operation: 'freeze',
    resource: 'BANDWIDTH',
    stakeAmount: STAKE_AMOUNT,
};

const createDeps = (
    pushTransaction: PushTransaction = () => Promise.resolve(ok({ txid: TXID })),
) => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        pushTransaction: mock<PushTransaction>(pushTransaction),
    };

    return {
        ...createMockDeps<TronKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const broadcast = (deps = createDeps(), overrides: Partial<BroadcastTronContractParams> = {}) =>
    broadcastTronContract(
        {
            account,
            composedStep: toComposedStep('0'),
            feeLevel: 'normal',
            signedStep,
            transactions: [],
            isMevProtectionEnabled: true,
            target: { addresses: [DESCRIPTOR], amount: STAKE_AMOUNT },
            tronSpecific,
            ...overrides,
        },
        deps,
    );

describe('broadcastTronContract', () => {
    it('pushes the signed transaction with the account identity, as the legacy push did', async () => {
        const deps = createDeps();

        await expect(broadcast(deps)).resolves.toMatchObject({ txid: TXID });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: SERIALIZED_TX,
            coin: 'trx',
            identity: account.deviceState,
            disableAlternativeRPC: false,
        });
    });

    it('returns the placeholder the legacy submit added, with the bandwidth a covered fee used', async () => {
        await expect(broadcast()).resolves.toEqual({
            txid: TXID,
            pendingTransaction: {
                type: 'self',
                amount: '0',
                fee: '0',
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: STAKE_AMOUNT }],
                tokens: [],
                internalTransfers: [],
                tronSpecific: { ...tronSpecific, bandwidthUsage: '282' },
                details: {
                    vin: [
                        {
                            n: 0,
                            addresses: [DESCRIPTOR],
                            isAddress: true,
                            isOwn: true,
                            isAccountOwned: true,
                        },
                    ],
                    vout: [{ value: STAKE_AMOUNT, n: 0, addresses: [DESCRIPTOR], isAddress: true }],
                    size: 0,
                    totalInput: '0',
                    totalOutput: STAKE_AMOUNT,
                },
            },
        });
    });

    it('records no bandwidth usage when the fee was paid in TRX', async () => {
        const { pendingTransaction } = await broadcast(createDeps(), {
            composedStep: toComposedStep('282000'),
        });

        expect(pendingTransaction).toMatchObject({ fee: '282000', tronSpecific });
        expect(pendingTransaction?.tronSpecific).not.toHaveProperty('bandwidthUsage');
    });

    it('leaves the deadline to the engine, as tron fixes no expiry the backend reports', async () => {
        const { pendingTransaction } = await broadcast();

        expect(pendingTransaction).not.toHaveProperty('deadline');
    });

    it('runs the step before the push with the signed txid, and pushes nothing when it throws', async () => {
        const deps = createDeps();
        const order: string[] = [];
        deps.blockchain.pushTransaction.mockImplementation(() => {
            order.push('push');

            return Promise.resolve(ok({ txid: TXID }));
        });
        const beforePush = jest.fn((txid: string) => {
            order.push(`report ${txid}`);

            return Promise.resolve();
        });

        await broadcast(deps, { beforePush });

        expect(order).toEqual([`report ${TXID}`, 'push']);

        const refusing = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

        await expect(
            broadcast(refusing, {
                beforePush: () => Promise.reject(new StakingAdapterError('report-failed')),
            }),
        ).rejects.toThrow(new StakingAdapterError('report-failed'));
    });

    it('resolves a transaction the account already has without pushing or reporting it again', async () => {
        const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));
        const beforePush = jest.fn(() => Promise.resolve());

        await expect(
            broadcast(deps, {
                transactions: [mockStakingTransaction({ txid: TXID })],
                beforePush,
            }),
        ).resolves.toEqual({ txid: TXID, pendingTransaction: null });
        expect(beforePush).not.toHaveBeenCalled();
    });

    it('refuses to push again a transaction the chain already rejected', async () => {
        const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

        await expect(
            broadcast(deps, {
                transactions: [mockStakingTransaction({ txid: TXID, type: 'failed' })],
            }),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.transactionFailed,
            isAccountStale: true,
        });
    });

    it('goes on under the signed txid whatever the node answers, and tells the product of another one', async () => {
        const deps = createDeps(() => Promise.resolve(ok({ txid: OTHER_TXID })));
        const onTxidMismatch = jest.fn();

        await expect(broadcast(deps, { onTxidMismatch })).resolves.toMatchObject({
            txid: TXID,
            pendingTransaction: { type: 'self' },
        });
        expect(onTxidMismatch).toHaveBeenCalledWith(OTHER_TXID);

        onTxidMismatch.mockClear();
        await broadcast(createDeps(), { onTxidMismatch });
        expect(onTxidMismatch).not.toHaveBeenCalled();
    });

    it('fails with the code of a refused push', async () => {
        const deps = createDeps(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'rejected' })),
        );

        await expect(broadcast(deps)).rejects.toThrow(
            new StakingAdapterError('Failure_UnknownCode'),
        );
    });

    it('resolves under the signed txid, with the placeholder, when the node already holds it', async () => {
        const deps = createDeps(() =>
            Promise.resolve(
                err({
                    code: 'Failure_UnknownCode',
                    message: 'Tron broadcasthex failed: DUP_TRANSACTION_ERROR Dup transaction.',
                }),
            ),
        );

        await expect(broadcast(deps)).resolves.toMatchObject({
            txid: TXID,
            pendingTransaction: { type: 'self', tronSpecific },
        });
    });

    it('still pushes a signed step whose placeholder cannot be built, without one', async () => {
        const deps = createDeps();

        await expect(broadcast(deps, { composedStep: mockComposedStakingStep() })).resolves.toEqual(
            { txid: TXID, pendingTransaction: null },
        );
        expect(deps.blockchain.pushTransaction).toHaveBeenCalled();
    });

    it('refuses a signed step of another kit before anything is pushed', async () => {
        const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

        await expect(broadcast(deps, { signedStep: mockSignedStakingStep() })).rejects.toThrow();
    });
});
