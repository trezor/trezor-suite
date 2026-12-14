import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingFeeLevel,
    type StakingStepOutput,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type {
    PrecomposedTransactionCardano,
    TrezorConnectCoreMethods,
} from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { CARDANO_TX_VALIDITY_MS } from '@trezor/network-cardano/constants';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { err, ok } from '@trezor/type-utils';

import { composeCardanoPlan, composeCardanoTransaction, isCardanoTestnet } from './compose';
import { type CardanoKitDeps, type CardanoStakingRequest } from './types';

type GetInfo = TrezorBlockchainApi['getInfo'];
type CardanoComposeTransaction = TrezorConnectCoreMethods['cardanoComposeTransaction'];

const DESCRIPTOR = 'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b';
const STAKING_PATH = "m/1852'/1815'/0'/2/0";
const CHANGE_ADDRESS = {
    address: 'addr1q8u30j2rchange',
    path: "m/1852'/1815'/0'/1/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
};
const USED_CHANGE_ADDRESS = { ...CHANGE_ADDRESS, address: 'addr1q8u30j2rused', transfers: 2 };
const UTXO = {
    txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
    vout: 1,
    amount: '88858306',
    blockHeight: 12_783_742,
    address: 'addr1q9xzs0ptused',
    path: "m/1852'/1815'/0'/0/0",
    confirmations: 1,
    cardanoSpecific: { unit: 'lovelace' },
};
const PROTOCOL_PARAMETERS = {
    epoch: 601,
    minFeeA: '44',
    minFeeB: '155381',
    maxTxSize: 16_384,
    maxValueSize: 5000,
    keyDeposit: '2000000',
    poolDeposit: '500000000',
    coinsPerUtxoByte: '4310',
};
const BLOCK_HEIGHT = 12_783_742;

const account = mockStakingAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: DESCRIPTOR,
    path: "m/1852'/1815'/0'",
    index: 0,
    balance: '100000000',
    availableBalance: '100000000',
    addresses: { used: [], unused: [], change: [USED_CHANGE_ADDRESS, CHANGE_ADDRESS] },
    utxo: [UTXO],
    misc: {},
});

const request: CardanoStakingRequest = {
    certificates: [{ type: PROTO.CardanoCertificateType.STAKE_DEREGISTRATION, path: STAKING_PATH }],
    withdrawals: [
        {
            amount: stakingAmountSchema.parse('5250000'),
            path: STAKING_PATH,
            stakeAddress: 'stake1u9ylzsgx',
        },
    ],
};

const outputs: StakingStepOutput[] = [
    { address: DESCRIPTOR, amount: stakingAmountSchema.parse('99824995') },
];

const finalPlan: PrecomposedTransactionCardano = {
    type: 'final',
    fee: '175005',
    feePerByte: '0',
    totalSpent: '175005',
    bytes: 454,
    ttl: 179_245_631,
    inputs: [{ path: UTXO.path, prev_hash: UTXO.txid, prev_index: UTXO.vout }],
    outputs: [
        {
            addressParameters: {
                addressType: 0,
                path: CHANGE_ADDRESS.path,
                stakingPath: STAKING_PATH,
            },
            amount: '93933301',
        },
    ],
    unsignedTx: { body: 'a4', hash: '00' },
};

type CreateDepsParams = {
    getInfo?: GetInfo;
    cardanoComposeTransaction?: CardanoComposeTransaction;
};

const createDeps = ({
    getInfo = () =>
        Promise.resolve(
            ok({
                url: 'http://localhost:3005',
                name: 'Cardano',
                shortcut: 'ada',
                testnet: false,
                version: '1',
                decimals: 6,
                blockHeight: BLOCK_HEIGHT,
                blockHash: 'hash',
                network: 'mainnet',
                cardanoProtocolParameters: PROTOCOL_PARAMETERS,
            }),
        ),
    cardanoComposeTransaction = () => Promise.resolve(ok([finalPlan])),
}: CreateDepsParams = {}) => {
    const blockchain = {
        getInfo: mock<GetInfo>(getInfo),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    // The Connect sign is overloaded, which the typed mock helpers cannot represent.
    const cardanoSignTransaction = jest.fn();
    cardanoSignTransaction.mockImplementation(() => {
        throw new Error('Method cardanoSignTransaction was not expected to be called');
    });
    const composeTransaction = mock<CardanoComposeTransaction>(cardanoComposeTransaction);
    const connect: Pick<
        TrezorConnectCoreMethods,
        'cardanoComposeTransaction' | 'cardanoSignTransaction'
    > = {
        cardanoComposeTransaction: composeTransaction,
        cardanoSignTransaction,
    };

    return {
        ...createMockDeps<CardanoKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        blockchain,
        composeTransaction,
    };
};

const compose = (deps = createDeps()) =>
    composeCardanoTransaction({ account, request, getOutputs: () => outputs }, deps);

describe('isCardanoTestnet', () => {
    it('answers for the Cardano network', () => {
        expect(isCardanoTestnet(asNetworkSymbol('ada'))).toBe(false);
    });

    it('refuses a symbol with no Cardano network', () => {
        expect(() => isCardanoTestnet(asNetworkSymbol('eth'))).toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork),
        );
    });
});

describe('composeCardanoPlan', () => {
    it('plans on the first unused change address with the protocol parameters the backend reports', async () => {
        const deps = createDeps();

        await expect(composeCardanoPlan({ account, request }, deps)).resolves.toEqual(finalPlan);
        expect(deps.composeTransaction).toHaveBeenCalledWith({
            account: { descriptor: DESCRIPTOR, utxo: [UTXO] },
            certificates: request.certificates,
            withdrawals: request.withdrawals,
            changeAddress: CHANGE_ADDRESS,
            addressParameters: {
                path: CHANGE_ADDRESS.path,
                addressType: PROTO.CardanoAddressType.BASE,
                stakingPath: STAKING_PATH,
            },
            testnet: false,
            protocolParameters: PROTOCOL_PARAMETERS,
        });
    });

    it.each<[string, GetInfo]>([
        [
            'answers nothing',
            () => Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'offline' })),
        ],
        [
            'reports no protocol parameters',
            () =>
                Promise.resolve(
                    ok({
                        url: 'http://localhost:3005',
                        name: 'Cardano',
                        shortcut: 'ada',
                        testnet: false,
                        version: '1',
                        decimals: 6,
                        blockHeight: BLOCK_HEIGHT,
                        blockHash: 'hash',
                        network: 'mainnet',
                    }),
                ),
        ],
    ])(
        'refuses to plan on the default protocol parameters when the backend %s',
        async (_name, getInfo) => {
            const deps = createDeps({ getInfo });

            await expect(composeCardanoPlan({ account, request }, deps)).rejects.toThrow(
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable),
            );
            expect(deps.composeTransaction).not.toHaveBeenCalled();
        },
    );

    it.each([
        ['change addresses', { ...account, addresses: { used: [], unused: [], change: [] } }],
        ['UTXOs', { ...account, utxo: undefined }],
    ])('refuses an account without %s', async (_name, accountWithout) => {
        const deps = createDeps();

        await expect(
            composeCardanoPlan({ account: accountWithout, request }, deps),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.accountNotReady));
        expect(deps.composeTransaction).not.toHaveBeenCalled();
    });

    it('carries the code of a refused compose and nothing else', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(
                    err({
                        code: 'Failure_UnknownCode',
                        message: `Invalid parameter "account.utxo" (= ${UTXO.address})`,
                    }),
                ),
        });

        await expect(composeCardanoPlan({ account, request }, deps)).rejects.toThrow(
            new StakingAdapterError('Failure_UnknownCode'),
        );
    });

    it('refuses a plan without a change output as an insufficient balance', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () => Promise.resolve(ok([{ ...finalPlan, outputs: [] }])),
        });

        await expect(composeCardanoPlan({ account, request }, deps)).resolves.toEqual({
            type: 'error',
            error: 'UTXO_BALANCE_INSUFFICIENT',
        });
    });

    it('fails a compose that answers no plan', async () => {
        const deps = createDeps({ cardanoComposeTransaction: () => Promise.resolve(ok([])) });

        await expect(composeCardanoPlan({ account, request }, deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composeFailed),
        );
    });
});

describe('composeCardanoTransaction', () => {
    it('prices one level by the plan and keeps only its totals', async () => {
        await expect(compose()).resolves.toEqual({
            feeLevels: {
                normal: {
                    type: 'final',
                    fee: '175005',
                    totalSpent: '175005',
                    feePerUnit: null,
                    feeLimit: null,
                    max: null,
                    extras: {},
                },
            },
            outputs,
            unsignedTx: {
                request,
                plan: {
                    fee: '175005',
                    totalSpent: '175005',
                },
            },
            validityMs: CARDANO_TX_VALIDITY_MS,
        });
    });

    it('turns an insufficient balance into the error level the forms show', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(ok([{ type: 'error', error: 'UTXO_BALANCE_INSUFFICIENT' }])),
        });

        await expect(compose(deps)).resolves.toEqual({
            feeLevels: {
                normal: {
                    type: 'error',
                    error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                    errorMessage: {
                        id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                        values: { networkDisplaySymbol: 'ADA' },
                    },
                },
            },
            outputs: [],
            unsignedTx: null,
            validityMs: null,
        });
    });

    it.each([
        [
            'a coin selection failure Connect names',
            { type: 'error', error: 'UTXO_VALUE_TOO_SMALL' },
            {
                type: 'error',
                error: 'UTXO_VALUE_TOO_SMALL',
                errorMessage: { id: 'TR_GENERIC_ERROR_TITLE' },
            },
        ],
        [
            'any other coin selection failure',
            { type: 'error', error: 'COINSELECT', message: 'Unsupported certificate type' },
            {
                type: 'error',
                error: STAKING_PRODUCT_ERROR_CODES.composeFailed,
                errorMessage: { id: 'TR_GENERIC_ERROR_TITLE' },
            },
        ],
        [
            'a plan that is not final',
            { type: 'nonfinal', fee: '1', feePerByte: '0', totalSpent: '1', bytes: 0 },
            {
                type: 'error',
                error: STAKING_PRODUCT_ERROR_CODES.planNotFinal,
                errorMessage: { id: 'TR_GENERIC_ERROR_TITLE' },
            },
        ],
    ] satisfies [string, PrecomposedTransactionCardano, StakingFeeLevel][])(
        'shows %s as an error level under its code',
        async (_name, plan, level) => {
            const deps = createDeps({
                cardanoComposeTransaction: () => Promise.resolve(ok([plan])),
            });

            await expect(compose(deps)).resolves.toEqual({
                feeLevels: { normal: level },
                outputs: [],
                unsignedTx: null,
                validityMs: null,
            });
        },
    );
});
