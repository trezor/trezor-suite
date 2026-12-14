import { StakingAdapterError, stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { broadcastCardanoTransaction } from './broadcast';
import {
    type CardanoKitBlockchainDep,
    type CardanoSignedPayload,
    type CardanoVinVout,
} from './types';

type PushTransaction = TrezorBlockchainApi['pushTransaction'];

const DESCRIPTOR = 'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b';
const TXID = 'f67d0ba095ab897c388c07f6911a70fb48ab4927652c7def353184eb3a4fe8a5';
const BLOCK_HEIGHT = 12_783_742;
const USED_ADDRESS = {
    address: 'addr1q9xzs0ptused',
    path: "m/1852'/1815'/0'/0/0",
    transfers: 3,
    balance: '100000000',
    sent: '0',
    received: '100000000',
};
const CHANGE_ADDRESS = {
    address: 'addr1q8u30j2rchange',
    path: "m/1852'/1815'/0'/1/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
};
const UTXOS = [
    {
        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
        vout: 1,
        amount: '88858306',
        blockHeight: BLOCK_HEIGHT,
        address: USED_ADDRESS.address,
        path: USED_ADDRESS.path,
        confirmations: 1,
        cardanoSpecific: { unit: 'lovelace' },
    },
    {
        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        vout: 0,
        amount: '11141694',
        blockHeight: BLOCK_HEIGHT,
        address: USED_ADDRESS.address,
        path: USED_ADDRESS.path,
        confirmations: 1,
        cardanoSpecific: { unit: 'lovelace' },
    },
];

const account = mockStakingAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: DESCRIPTOR,
    path: "m/1852'/1815'/0'",
    index: 0,
    addresses: { used: [USED_ADDRESS], unused: [], change: [CHANGE_ADDRESS] },
    utxo: UTXOS,
    misc: {},
});

const FEE = stakingAmountSchema.parse('176281');

const vin: CardanoVinVout[] = UTXOS.map(utxo => ({
    n: utxo.vout,
    addresses: [utxo.address],
    isAddress: true,
    value: stakingAmountSchema.parse(utxo.amount),
    isAccountOwned: true,
}));
const vout: CardanoVinVout[] = [
    {
        n: 0,
        addresses: [CHANGE_ADDRESS.address],
        isAddress: true,
        value: stakingAmountSchema.parse('97823719'),
        isAccountOwned: true,
    },
];

const signedPayload: CardanoSignedPayload = {
    txid: TXID,
    fee: FEE,
    deposit: stakingAmountSchema.parse('2000000'),
    withdrawal: null,
    vin,
    vout,
};

const signedStep = mockSignedStakingStep({ serializedTx: '84a4signed', signedPayload });

const createDeps = (
    pushTransaction: PushTransaction = () => Promise.resolve(ok({ txid: TXID })),
) => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        pushTransaction: mock<PushTransaction>(pushTransaction),
    };

    return {
        ...createMockDeps<CardanoKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const broadcast = (
    deps = createDeps(),
    overrides: Partial<Parameters<typeof broadcastCardanoTransaction>[0]> = {},
) =>
    broadcastCardanoTransaction(
        {
            account,
            signedStep,
            transactions: [],
            isMevProtectionEnabled: true,
            subtype: 'stake_registration',
            assertStepCurrent: () => {},
            ...overrides,
        },
        deps,
    );

describe('broadcastCardanoTransaction', () => {
    it('pushes the signed transaction without an identity, as the legacy push did', async () => {
        const deps = createDeps();

        await expect(broadcast(deps)).resolves.toMatchObject({ txid: TXID });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: signedStep.serializedTx,
            coin: 'ada',
            disableAlternativeRPC: false,
        });
    });

    it('disables the alternative RPC without MEV protection', async () => {
        const deps = createDeps();

        await broadcast(deps, { isMevProtectionEnabled: false });

        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ disableAlternativeRPC: true }),
        );
    });

    it('returns the placeholder of the signed transaction to self as Blockfrost reports it', async () => {
        await expect(broadcast()).resolves.toEqual({
            txid: TXID,
            pendingTransaction: {
                type: 'self',
                amount: FEE,
                fee: FEE,
                targets: [],
                tokens: [],
                internalTransfers: [],
                cardanoSpecific: {
                    subtype: 'stake_registration',
                    withdrawal: undefined,
                    deposit: '2000000',
                },
                details: {
                    vin,
                    vout,
                    size: 0,
                    totalInput: '100000000',
                    totalOutput: '97823719',
                },
            },
        });
    });

    it('shows the rewards a deregistration withdraws next to the deposit it refunds', async () => {
        const { pendingTransaction } = await broadcast(createDeps(), {
            signedStep: mockSignedStakingStep({
                signedPayload: {
                    ...signedPayload,
                    withdrawal: stakingAmountSchema.parse('5250000'),
                },
            }),
            subtype: 'stake_deregistration',
        });

        expect(pendingTransaction?.cardanoSpecific).toEqual({
            subtype: 'stake_deregistration',
            withdrawal: '5250000',
            deposit: '2000000',
        });
    });

    it('resolves a transaction the account already has without pushing it again', async () => {
        const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

        await expect(
            broadcast(deps, { transactions: [mockStakingTransaction({ txid: TXID })] }),
        ).resolves.toEqual({ txid: TXID, pendingTransaction: null });
    });

    it('pushes nothing when the account no longer allows the signed transaction', async () => {
        const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));
        const stale = new StakingAdapterError('composed-step-stale', { isAccountStale: true });

        await expect(
            broadcast(deps, {
                assertStepCurrent: () => {
                    throw stale;
                },
            }),
        ).rejects.toBe(stale);
    });

    it('resolves a transaction the account already has before checking it is still current', async () => {
        const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));
        const assertStepCurrent = jest.fn();

        await broadcast(deps, {
            transactions: [mockStakingTransaction({ txid: TXID })],
            assertStepCurrent,
        });

        expect(assertStepCurrent).not.toHaveBeenCalled();
    });

    it('leaves the deadline to the engine, as cardano fixes no expiry on the chain', async () => {
        const { pendingTransaction } = await broadcast();

        expect(pendingTransaction).not.toHaveProperty('deadline');
    });

    it('names the subtype the broadcast is given', async () => {
        const { pendingTransaction } = await broadcast(createDeps(), {
            subtype: 'governance_delegation',
        });

        expect(pendingTransaction?.cardanoSpecific?.subtype).toBe('governance_delegation');
    });

    it('fails with the code of a refused push', async () => {
        const deps = createDeps(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'rejected' })),
        );

        await expect(broadcast(deps)).rejects.toThrow(
            new StakingAdapterError('Failure_UnknownCode'),
        );
    });

    it('still pushes a signed step whose placeholder cannot be built, without one', async () => {
        const deps = createDeps();

        await expect(broadcast(deps, { signedStep: mockSignedStakingStep() })).resolves.toEqual({
            txid: TXID,
            pendingTransaction: null,
        });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalled();
    });
});
