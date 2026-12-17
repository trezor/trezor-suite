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
    mockStakingFinalFeeLevel,
    mockStakingRunOnDevice,
    mockStakingSigningDevice,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { ERRORS, TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { tronTxIdFromRawData } from '@trezor/network-tron/utils';
import { buildFreezeBalanceV2Contract } from '@trezor/network-tron-suite-common';
import { err, ok } from '@trezor/type-utils';

import { type SignTronContractParams, signTronContract } from './sign';
import { type TronKitDeps, tronUnsignedTxSchema } from './types';

type GetInfo = TrezorBlockchainApi['getInfo'];
type TronComposeTransaction = TrezorConnectCoreMethods['tronComposeTransaction'];
type TronSignTransaction = TrezorConnectCoreMethods['tronSignTransaction'];

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const PATH = "m/44'/195'/0'/0/0";
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const BLOCK = {
    blockHeight: 75_000_000,
    blockHash: '0000000004787c40b1b1a8b4a4f0b3b3d7c9e7a2a1b0c9d8e7f6a5b4c3d2e1f0',
};
const RAW_DATA_HEX = '0a027c4022080000000004787c40';
const SERIALIZED_TX = `${RAW_DATA_HEX}1241signed`;

const BANDWIDTH = 282;

const tronResources = {
    availableStakedBandwidth: 0,
    totalStakedBandwidth: 0,
    availableFreeBandwidth: 600,
    totalFreeBandwidth: 600,
    availableEnergy: 13_000,
    totalEnergy: 13_000,
    totalEnergyLimit: 180_000_000_000,
    totalEnergyWeight: 14_000_000_000,
    totalBandwidthLimit: 43_200_000_000,
    totalBandwidthWeight: 26_000_000_000,
};

// The free bandwidth covers the bytes, so the composed fee is zero.
const account = mockStakingAccount({
    symbol: asNetworkSymbol('trx'),
    descriptor: DESCRIPTOR,
    path: PATH,
    misc: { tronResources },
});

const accountWithoutBandwidth = {
    ...account,
    misc: { tronResources: { ...tronResources, availableFreeBandwidth: 0 } },
};

const device = mockStakingSigningDevice();

const contract = buildFreezeBalanceV2Contract({
    ownerHex: OWNER_HEX,
    balance: 100_000_000,
    resourceType: 'bandwidth',
});

const composedStep = mockComposedStakingStep({
    feeLevels: {
        normal: mockStakingFinalFeeLevel({
            fee: stakingAmountSchema.parse('0'),
            totalSpent: stakingAmountSchema.parse('100000000'),
        }),
    },
    unsignedTx: tronUnsignedTxSchema.parse({ contract, bandwidth: BANDWIDTH }),
});

const composedTransaction = {
    rawDataHex: RAW_DATA_HEX,
    ref_block_bytes: '7c40',
    ref_block_hash: '0000000004787c40',
    expiration: 1_800_003_600_000,
    timestamp: 1_800_000_000_000,
    bandwidth: BANDWIDTH,
};

type CreateDepsParams = {
    getInfo?: GetInfo;
    tronComposeTransaction?: TronComposeTransaction;
    tronSignTransaction?: TronSignTransaction;
};

const createDeps = ({
    getInfo = () =>
        Promise.resolve(
            ok({
                url: 'https://trx1.trezor.io',
                name: 'Tron',
                shortcut: 'trx',
                testnet: false,
                version: '1',
                decimals: 6,
                network: 'mainnet',
                ...BLOCK,
            }),
        ),
    tronComposeTransaction = () => Promise.resolve(ok(composedTransaction)),
    tronSignTransaction = () =>
        Promise.resolve(
            ok({ signature: 'sig', serializedTx: SERIALIZED_TX, rawDataHex: RAW_DATA_HEX }),
        ),
}: CreateDepsParams = {}) => {
    const blockchain = {
        getInfo: mock<GetInfo>(getInfo),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    const composeTransaction = mock<TronComposeTransaction>(tronComposeTransaction);
    const signTransaction = mock<TronSignTransaction>(tronSignTransaction);
    const connect = {
        tronComposeTransaction: composeTransaction,
        tronSignTransaction: signTransaction,
    };

    return {
        ...createMockDeps<TronKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        blockchain,
        composeTransaction,
        signTransaction,
    };
};

const runOnDevice = mockStakingRunOnDevice({ device });

const sign = (deps = createDeps(), overrides: Partial<SignTronContractParams> = {}) =>
    signTronContract(
        {
            account,
            composedStep,
            feeLevel: 'normal',
            getAccount: () => account,
            runOnDevice,
            ...overrides,
        },
        deps,
    );

describe('signTronContract', () => {
    it('composes on the block of this moment and signs that, as legacy did', async () => {
        const deps = createDeps();
        const txid = tronTxIdFromRawData(RAW_DATA_HEX);

        await expect(sign(deps)).resolves.toEqual({
            serializedTx: SERIALIZED_TX,
            details: { kind: 'tron', txid },
        });
        expect(deps.blockchain.getInfo).toHaveBeenCalledWith({
            coin: 'trx',
            identity: account.deviceState,
        });
        expect(deps.composeTransaction).toHaveBeenCalledWith({ contract, ...BLOCK });
        expect(deps.signTransaction).toHaveBeenCalledWith({
            device,
            callId: MOCK_STAKING_CALL_ID,
            path: PATH,
            ref_block_bytes: composedTransaction.ref_block_bytes,
            ref_block_hash: composedTransaction.ref_block_hash,
            expiration: composedTransaction.expiration,
            timestamp: composedTransaction.timestamp,
            contract: [contract],
            chunkify: true,
        });
    });

    it('reads the block and composes before the device, and signs nothing when the device refuses', async () => {
        const deps = createDeps();
        // The engine refuses the device call of a signing the user cancelled meanwhile.
        const refusingDevice = () =>
            Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled));

        await expect(sign(deps, { runOnDevice: refusingDevice })).rejects.toThrow(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled),
        );
        expect(deps.composeTransaction).toHaveBeenCalled();
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('sends the step back to compose once the bandwidth the account has now no longer covers the bytes', async () => {
        const deps = createDeps();

        await expect(
            sign(deps, { getAccount: () => accountWithoutBandwidth }),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.composedStepStale,
            isAccountStale: true,
        });
        expect(deps.composeTransaction).toHaveBeenCalled();
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('prices the bytes of the real block, which the device signs', async () => {
        // The composed step was priced on fewer bytes than the real block takes.
        const deps = createDeps({
            tronComposeTransaction: () =>
                Promise.resolve(ok({ ...composedTransaction, bandwidth: 700 })),
        });

        await expect(sign(deps)).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.composedStepStale,
            isAccountStale: true,
        });
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it("runs the product's check once the device slot opens, before the signature", async () => {
        const deps = createDeps();
        const verifyBeforeDevice = jest.fn(() => {
            expect(deps.composeTransaction).toHaveBeenCalled();
            expect(deps.signTransaction).not.toHaveBeenCalled();
            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged, {
                isAccountStale: true,
            });
        });

        await expect(sign(deps, { verifyBeforeDevice })).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged,
            isAccountStale: true,
        });
        expect(verifyBeforeDevice).toHaveBeenCalledTimes(1);
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('refuses a composed step whose level is not priced', async () => {
        const deps = createDeps();

        await expect(sign(deps, { feeLevel: 'custom' })).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeLevelUnavailable),
        );
        expect(deps.blockchain.getInfo).not.toHaveBeenCalled();
    });

    it('signs nothing without the block of this moment', async () => {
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

    it('signs nothing when the compose on the block fails', async () => {
        const deps = createDeps({
            tronComposeTransaction: () =>
                Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'invalid' })),
        });

        await expect(sign(deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composeFailed),
        );
        expect(deps.signTransaction).not.toHaveBeenCalled();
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
        const deps = createDeps({ tronSignTransaction: () => Promise.resolve(err(error)) });

        await expect(sign(deps)).rejects.toThrow(new StakingAdapterError(code));
    });

    it.each([
        ['the serialized transaction', { signature: 'sig', rawDataHex: RAW_DATA_HEX }],
        ['the raw data', { signature: 'sig', serializedTx: SERIALIZED_TX }],
    ])('fails a signature the device returned without %s', async (_name, payload) => {
        const deps = createDeps({ tronSignTransaction: () => Promise.resolve(ok(payload)) });

        await expect(sign(deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.failed),
        );
    });

    it('refuses a composed step of another kit', async () => {
        const deps = createDeps();

        await expect(sign(deps, { composedStep: mockComposedStakingStep() })).rejects.toThrow();
        expect(deps.blockchain.getInfo).not.toHaveBeenCalled();
    });
});
