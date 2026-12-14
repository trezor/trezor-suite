import {
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockComposedStakingStep,
    mockStakingAccount,
    mockStakingRunOnDevice,
    mockStakingSigningDevice,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type {
    ERRORS,
    PrecomposedTransactionFinalCardano,
    TrezorConnectCoreMethods,
} from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { err, ok } from '@trezor/type-utils';

import { signCardanoTransaction } from './sign';
import { type CardanoKitDeps, type CardanoStakingRequest, cardanoUnsignedTxSchema } from './types';

type CardanoComposeTransaction = TrezorConnectCoreMethods['cardanoComposeTransaction'];
type CardanoSignTransaction = TrezorConnectCoreMethods['cardanoSignTransaction'];
// The Connect sign is overloaded, which the typed mock helper cannot represent; the implementation
// takes the extended overload the kit calls.
type SignCardanoTransactionImpl = (
    params: Parameters<CardanoSignTransaction>[0],
) => ReturnType<CardanoSignTransaction>;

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
const SERIALIZED_TX = '84a4signed';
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

const account = mockStakingAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: DESCRIPTOR,
    path: "m/1852'/1815'/0'",
    index: 0,
    accountType: 'normal',
    addresses: { used: [], unused: [], change: [CHANGE_ADDRESS] },
    utxo: [UTXO],
    misc: {},
});

const device = mockStakingSigningDevice();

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

const toPlan = (fee: string): PrecomposedTransactionFinalCardano => ({
    type: 'final',
    fee,
    feePerByte: '0',
    totalSpent: fee,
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
    unsignedTx: { body: `a4${fee}`, hash: '00' },
});

const composedPlan = toPlan('175005');
const replannedPlan = toPlan('175049');

const composedStep = mockComposedStakingStep({
    unsignedTx: cardanoUnsignedTxSchema.parse({
        request,
        plan: {
            fee: composedPlan.fee,
            totalSpent: composedPlan.totalSpent,
        },
    }),
});

type GetInfo = TrezorBlockchainApi['getInfo'];

type CreateDepsParams = {
    getInfo?: GetInfo;
    cardanoComposeTransaction?: CardanoComposeTransaction;
    cardanoSignTransaction?: SignCardanoTransactionImpl;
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
                blockHeight: 12_783_742,
                blockHash: 'hash',
                network: 'mainnet',
                cardanoProtocolParameters: PROTOCOL_PARAMETERS,
            }),
        ),
    cardanoComposeTransaction = () => Promise.resolve(ok([replannedPlan])),
    cardanoSignTransaction = () =>
        Promise.resolve(ok({ hash: '00', witnesses: [], serializedTx: SERIALIZED_TX })),
}: CreateDepsParams = {}) => {
    const blockchain = {
        getInfo: mock<GetInfo>(getInfo),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    const composeTransaction = mock<CardanoComposeTransaction>(cardanoComposeTransaction);
    const signTransaction = jest.fn();
    signTransaction.mockImplementation(cardanoSignTransaction);
    const connect: Pick<
        TrezorConnectCoreMethods,
        'cardanoComposeTransaction' | 'cardanoSignTransaction'
    > = {
        cardanoComposeTransaction: composeTransaction,
        cardanoSignTransaction: signTransaction,
    };

    return {
        ...createMockDeps<CardanoKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        composeTransaction,
        signTransaction,
    };
};

const runOnDevice = mockStakingRunOnDevice({ device });

const sign = (deps = createDeps(), runOnDeviceOverride = runOnDevice) =>
    signCardanoTransaction({ account, composedStep, runOnDevice: runOnDeviceOverride }, deps);

describe('signCardanoTransaction', () => {
    it('plans again on the current UTXOs and signs that plan, as legacy did', async () => {
        const deps = createDeps();

        await expect(sign(deps)).resolves.toEqual({
            serializedTx: SERIALIZED_TX,
            details: null,
            signedPayload: {
                txid: '00',
                fee: replannedPlan.fee,
                deposit: null,
                withdrawal: '5250000',
                vin: [{ n: 1, addresses: [UTXO.address], isAddress: true, value: UTXO.amount }],
                vout: [
                    {
                        n: 0,
                        addresses: [CHANGE_ADDRESS.address],
                        isAddress: true,
                        value: '93933301',
                        isAccountOwned: true,
                    },
                ],
            },
        });
        expect(deps.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                certificates: request.certificates,
                withdrawals: request.withdrawals,
                protocolParameters: PROTOCOL_PARAMETERS,
            }),
        );
        expect(deps.signTransaction).toHaveBeenCalledWith({
            signingMode: PROTO.CardanoTxSigningMode.ORDINARY_TRANSACTION,
            device,
            callId: MOCK_STAKING_CALL_ID,
            inputs: replannedPlan.inputs,
            outputs: replannedPlan.outputs,
            unsignedTx: replannedPlan.unsignedTx,
            testnet: false,
            fee: replannedPlan.fee,
            protocolMagic: 764_824_073,
            networkId: 1,
            derivationType: PROTO.CardanoDerivationType.ICARUS,
            tagCborSets: true,
            ttl: '179245631',
            chunkify: true,
            certificates: request.certificates,
            withdrawals: request.withdrawals,
        });
    });

    it('keeps the deposit a deregistration refunds as Blockfrost reports it', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(ok([{ ...replannedPlan, deposit: '-2000000' }])),
        });

        await expect(sign(deps)).resolves.toMatchObject({
            signedPayload: { deposit: '2000000', withdrawal: '5250000' },
        });
    });

    it('keeps a signature whose payload cannot be built, logging only the reason', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const deps = createDeps({
            cardanoSignTransaction: () =>
                Promise.resolve(ok({ hash: '', witnesses: [], serializedTx: SERIALIZED_TX })),
        });

        await expect(sign(deps)).resolves.toEqual({ serializedTx: SERIALIZED_TX, details: null });
        expect(warn).toHaveBeenCalledWith('Cardano signed payload unavailable: ZodError');

        warn.mockRestore();
    });

    it('leaves out the certificates and the withdrawals a plan has none of', async () => {
        const deps = createDeps();
        const voteStep = mockComposedStakingStep({
            unsignedTx: {
                ...cardanoUnsignedTxSchema.parse(composedStep.unsignedTx),
                request: { certificates: [], withdrawals: [] },
            },
        });

        await signCardanoTransaction({ account, composedStep: voteStep, runOnDevice }, deps);

        const [params] = deps.signTransaction.mock.calls[0] ?? [];

        expect(params).not.toHaveProperty('certificates');
        expect(params).not.toHaveProperty('withdrawals');
    });

    it('plans again before the device and signs nothing when the device refuses', async () => {
        const deps = createDeps();
        // The engine refuses the device call of a signing the user cancelled meanwhile.
        const refusingDevice = () =>
            Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled));

        await expect(sign(deps, refusingDevice)).rejects.toThrow(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled),
        );
        expect(deps.composeTransaction).toHaveBeenCalled();
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('composes the step again when the UTXOs of this moment no longer cover it', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(ok([{ type: 'error', error: 'UTXO_BALANCE_INSUFFICIENT' }])),
        });

        await expect(sign(deps)).rejects.toMatchObject({
            code: STAKING_SIGNING_ERROR_CODES.insufficientBalance,
            isAccountStale: true,
        });
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('composes the step again when the plan of this moment would burn the balance', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(ok([{ ...replannedPlan, outputs: [] }])),
        });

        await expect(sign(deps)).rejects.toMatchObject({
            code: STAKING_SIGNING_ERROR_CODES.insufficientBalance,
            isAccountStale: true,
        });
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('refuses a coin selection failure under its code, never its message', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(
                    ok([
                        {
                            type: 'error',
                            error: 'COINSELECT',
                            message: 'Unsupported certificate type',
                        },
                    ]),
                ),
        });

        await expect(sign(deps)).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.composeFailed,
            isAccountStale: false,
        });
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('signs nothing without the protocol parameters of this moment', async () => {
        const deps = createDeps({
            getInfo: () =>
                Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'offline' })),
        });

        await expect(sign(deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable),
        );
        expect(deps.composeTransaction).not.toHaveBeenCalled();
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('refuses a plan that is not final', async () => {
        const deps = createDeps({
            cardanoComposeTransaction: () =>
                Promise.resolve(
                    ok([
                        { type: 'nonfinal', fee: '1', feePerByte: '0', totalSpent: '1', bytes: 0 },
                    ]),
                ),
        });

        await expect(sign(deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.planNotFinal),
        );
    });

    const signingFailures: [string, ERRORS.SerializedError, string][] = [
        [
            'a cancelled signing',
            { code: 'Failure_ActionCancelled', message: 'cancelled' },
            STAKING_SIGNING_ERROR_CODES.cancelled,
        ],
        ['a failed signing', { code: 'Failure_DataError', message: 'data' }, 'Failure_DataError'],
    ];

    it.each(signingFailures)('maps %s to its signing code', async (_name, error, code) => {
        const deps = createDeps({
            cardanoSignTransaction: () => Promise.resolve(err(error)),
        });

        await expect(sign(deps)).rejects.toThrow(new StakingAdapterError(code));
    });

    it('refuses a composed step of another kit', async () => {
        const deps = createDeps();

        await expect(
            signCardanoTransaction(
                {
                    account,
                    composedStep: mockComposedStakingStep(),
                    runOnDevice,
                },
                deps,
            ),
        ).rejects.toThrow();
        expect(deps.composeTransaction).not.toHaveBeenCalled();
    });
});
