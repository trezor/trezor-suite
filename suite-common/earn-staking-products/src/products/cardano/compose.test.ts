import {
    type ComposeStepParams,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingFeeInfo,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingScenario,
    MOCK_CARDANO_EVERSTAKE_POOL,
    MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type {
    PrecomposedTransactionFinalCardano,
    TrezorConnectCoreMethods,
} from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    getCardanoPoolIdHex,
} from '@trezor/network-cardano-suite-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { ok } from '@trezor/type-utils';

import { composeCardanoStep, getCardanoStakingRequest } from './compose';
import { type CardanoStepPayload } from './types';
import type { CardanoKitDeps } from '../../kits/cardano/types';

type CardanoComposeTransaction = TrezorConnectCoreMethods['cardanoComposeTransaction'];

const STAKING_PATH = "m/1852'/1815'/0'/2/0";
const STAKE_ADDRESS = 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc';
const CHANGE_ADDRESS = {
    address: 'addr1q8u30j2rchange',
    path: "m/1852'/1815'/0'/1/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
};
const UTXO = {
    txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
    vout: 1,
    amount: '100000000',
    blockHeight: 12_783_742,
    address: 'addr1q9xzs0ptused',
    path: "m/1852'/1815'/0'/0/0",
    confirmations: 1,
    cardanoSpecific: { unit: 'lovelace' },
};

const mockAccount = (scenario: CardanoStakingScenario) =>
    mockCardanoStakingAccount(scenario, {
        addresses: { used: [], unused: [], change: [CHANGE_ADDRESS] },
        utxo: [UTXO],
        availableBalance: '100000000',
    });

const delegate: CardanoStepPayload = {
    kind: 'delegate',
    register: true,
    poolId: MOCK_CARDANO_EVERSTAKE_POOL,
    drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
};

const toPlan = (fee: string, deposit?: string): PrecomposedTransactionFinalCardano => ({
    type: 'final',
    fee,
    feePerByte: '0',
    ...(deposit === undefined ? {} : { deposit }),
    totalSpent: (BigInt(fee) + BigInt(deposit ?? '0')).toString(),
    bytes: 400,
    ttl: 179_245_631,
    inputs: [{ path: UTXO.path, prev_hash: UTXO.txid, prev_index: UTXO.vout }],
    outputs: [
        {
            addressParameters: {
                addressType: 0,
                path: CHANGE_ADDRESS.path,
                stakingPath: STAKING_PATH,
            },
            amount: '97823719',
        },
    ],
    unsignedTx: { body: 'a4', hash: '00' },
});

const createDeps = (plan: PrecomposedTransactionFinalCardano = toPlan('176281', '2000000')) => {
    const blockchain = {
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: 'http://localhost:3005',
                    name: 'Cardano',
                    shortcut: 'ada',
                    testnet: false,
                    version: '1',
                    decimals: 6,
                    blockHeight: 12_783_742,
                    blockHash: 'hash',
                    network: 'mainnet',
                    cardanoProtocolParameters: MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
                }),
            ),
        ),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    const composeTransaction = mock<CardanoComposeTransaction>(() => Promise.resolve(ok([plan])));
    const cardanoSignTransaction = jest.fn();
    const connect: Pick<
        TrezorConnectCoreMethods,
        'cardanoComposeTransaction' | 'cardanoSignTransaction'
    > = { cardanoComposeTransaction: composeTransaction, cardanoSignTransaction };

    return {
        ...createMockDeps<CardanoKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        composeTransaction,
    };
};

const compose = (
    scenario: CardanoStakingScenario,
    payload: CardanoStepPayload,
    deps = createDeps(),
    overrides: Partial<ComposeStepParams> = {},
) =>
    composeCardanoStep(
        {
            account: mockAccount(scenario),
            plan: mockStakingPlan(),
            step: mockStakingStep({ payload }),
            transactions: [],
            productInfo: null,
            customFee: null,
            feeInfo: mockStakingFeeInfo(),
            stepOptions: {},
            ...overrides,
        },
        deps,
    );

describe('getCardanoStakingRequest', () => {
    it('registers, delegates and votes for a first stake', () => {
        expect(
            getCardanoStakingRequest({ account: mockAccount('notDelegated'), payload: delegate }),
        ).toEqual({
            certificates: [
                { type: PROTO.CardanoCertificateType.STAKE_REGISTRATION, path: STAKING_PATH },
                {
                    type: PROTO.CardanoCertificateType.STAKE_DELEGATION,
                    path: STAKING_PATH,
                    pool: getCardanoPoolIdHex(MOCK_CARDANO_EVERSTAKE_POOL),
                },
                {
                    type: PROTO.CardanoCertificateType.VOTE_DELEGATION,
                    path: STAKING_PATH,
                    dRep: { type: PROTO.CardanoDRepType.ABSTAIN },
                },
            ],
            withdrawals: [],
        });
    });

    it('delegates alone when the vote is kept', () => {
        expect(
            getCardanoStakingRequest({
                account: mockAccount('externalPool'),
                payload: { ...delegate, register: false, drepId: null },
            }).certificates.map(({ type }) => type),
        ).toEqual([PROTO.CardanoCertificateType.STAKE_DELEGATION]);
    });

    it.each([
        [
            'no confidence',
            CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
            { type: PROTO.CardanoDRepType.NO_CONFIDENCE },
        ],
        [
            'a key hash',
            'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp',
            {
                type: PROTO.CardanoDRepType.KEY_HASH,
                keyHash: '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39',
            },
        ],
    ])('votes for %s', (_name, drepId, dRep) => {
        expect(
            getCardanoStakingRequest({
                account: mockAccount('notDelegated'),
                payload: { ...delegate, drepId },
            }).certificates.at(-1),
        ).toEqual({ type: PROTO.CardanoCertificateType.VOTE_DELEGATION, path: STAKING_PATH, dRep });
    });

    it('refuses a DRep id it cannot decode', () => {
        expect(() =>
            getCardanoStakingRequest({
                account: mockAccount('notDelegated'),
                payload: { ...delegate, drepId: 'not-a-drep' },
            }),
        ).toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidDrep));
    });

    it('deregisters and withdraws the rewards the key holds', () => {
        expect(
            getCardanoStakingRequest({
                account: mockAccount('everstake'),
                payload: { kind: 'deregister' },
            }),
        ).toEqual({
            certificates: [
                { type: PROTO.CardanoCertificateType.STAKE_DEREGISTRATION, path: STAKING_PATH },
            ],
            withdrawals: [{ amount: '5250000', path: STAKING_PATH, stakeAddress: STAKE_ADDRESS }],
        });
    });

    it('deregisters without a withdrawal when there are no rewards', () => {
        expect(
            getCardanoStakingRequest({
                account: mockAccount('everstakeNoRewards'),
                payload: { kind: 'deregister' },
            }).withdrawals,
        ).toEqual([]);
    });

    it('withdraws the rewards alone for a claim', () => {
        expect(
            getCardanoStakingRequest({
                account: mockAccount('everstake'),
                payload: { kind: 'claim' },
            }),
        ).toEqual({
            certificates: [],
            withdrawals: [{ amount: '5250000', path: STAKING_PATH, stakeAddress: STAKE_ADDRESS }],
        });
    });

    it('votes alone for a vote', () => {
        expect(
            getCardanoStakingRequest({
                account: mockAccount('everstake'),
                payload: { kind: 'vote', drepId: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID },
            }),
        ).toEqual({
            certificates: [
                {
                    type: PROTO.CardanoCertificateType.VOTE_DELEGATION,
                    path: STAKING_PATH,
                    dRep: { type: PROTO.CardanoDRepType.NO_CONFIDENCE },
                },
            ],
            withdrawals: [],
        });
    });

    it('refuses a vote for a DRep it cannot decode', () => {
        expect(() =>
            getCardanoStakingRequest({
                account: mockAccount('everstake'),
                payload: { kind: 'vote', drepId: 'not-a-drep' },
            }),
        ).toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidDrep));
    });

    it('refuses a claim on a key without rewards', () => {
        expect(() =>
            getCardanoStakingRequest({
                account: mockAccount('everstakeNoRewards'),
                payload: { kind: 'claim' },
            }),
        ).toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToClaim));
    });
});

describe('composeCardanoStep', () => {
    it('shows the balance a delegation keeps, less the fee and the deposit', async () => {
        const composed = await compose('notDelegated', delegate);

        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', fee: '176281' });
        expect(composed.outputs).toEqual([
            { address: mockAccount('notDelegated').descriptor, amount: '97823719' },
        ]);
    });

    it('shows the balance a deregistration keeps, less the fee', async () => {
        const composed = await compose(
            'everstake',
            { kind: 'deregister' },
            createDeps(toPlan('175005')),
        );

        expect(composed.outputs).toEqual([
            { address: mockAccount('everstake').descriptor, amount: '99824995' },
        ]);
    });

    it('shows the rewards a claim withdraws', async () => {
        const composed = await compose(
            'everstake',
            { kind: 'claim' },
            createDeps(toPlan('174345')),
        );

        expect(composed.outputs).toEqual([
            { address: mockAccount('everstake').descriptor, amount: '5250000' },
        ]);
    });

    it('shows nothing moving for a vote', async () => {
        const composed = await compose(
            'everstake',
            { kind: 'vote', drepId: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID },
            createDeps(toPlan('171969')),
        );

        expect(composed.outputs).toEqual([
            { address: mockAccount('everstake').descriptor, amount: '0' },
        ]);
    });

    it('keeps the plan it composed for the sign and the broadcast', async () => {
        const composed = await compose('notDelegated', delegate);

        expect(composed.unsignedTx).toMatchObject({
            request: { withdrawals: [] },
            plan: { fee: '176281', totalSpent: '2176281' },
        });
    });

    it('refuses a step of another product', async () => {
        const deps = createDeps();

        await expect(
            compose('notDelegated', delegate, deps, {
                step: mockStakingStep({ payload: { kind: 'stake', amount: '1' } }),
            }),
        ).rejects.toThrow();
        expect(deps.composeTransaction).not.toHaveBeenCalled();
    });

    it('shows nothing of a plan the coin selection refused', async () => {
        const deps = createDeps();
        deps.composeTransaction.mockImplementation(() =>
            Promise.resolve(ok([{ type: 'error', error: 'UTXO_BALANCE_INSUFFICIENT' }])),
        );

        await expect(compose('notDelegated', delegate, deps)).resolves.toMatchObject({
            feeLevels: { normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' } },
            outputs: [{ amount: stakingAmountSchema.parse('0') }],
            unsignedTx: null,
        });
    });
});
