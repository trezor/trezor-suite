import type { AdaPools } from '@suite-common/earn-staking-api';
import {
    StakingAdapterError,
    type StakingProvider,
    stakingProviderSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_CARDANO_EVERSTAKE_OTHER_POOL,
    MOCK_CARDANO_EVERSTAKE_POOL,
    MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type {
    PrecomposedTransactionFinalCardano,
    TrezorConnectCoreMethods,
} from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import {
    mockGetTrezorBlockchain,
    mockGetTrezorConnect,
} from '@trezor/network-module-suite-common-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { ok } from '@trezor/type-utils';

import { everstakeProvider } from '../../../providers/everstake';
import { fivebinariesProvider } from '../../../providers/fivebinaries';
import { luganodesProvider } from '../../../providers/luganodes';
import { CARDANO_EVERSTAKE_DEFAULT_POOL_ID } from '../constants';
import { CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES } from '../messageSystemFeatures';
import { toCardanoDrepOptions } from '../options';
import {
    type CardanoEverstakeNativeProductDeps,
    createCardanoEverstakeNativeProduct,
} from './product';

const adaPools: AdaPools = {
    pools: [{ apy: 2.06, saturation: 62.64, id: MOCK_CARDANO_EVERSTAKE_POOL }],
};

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
    amount: '100000000',
    blockHeight: 12_783_742,
    address: 'addr1q9xzs0ptused',
    path: "m/1852'/1815'/0'/0/0",
    confirmations: 1,
    cardanoSpecific: { unit: 'lovelace' },
};
const SERIALIZED_TX = '84a4signed';

const composedPlan: PrecomposedTransactionFinalCardano = {
    type: 'final',
    fee: '176281',
    feePerByte: '0',
    deposit: '2000000',
    totalSpent: '2176281',
    bytes: 483,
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
};

const createDeps = () =>
    createMockDeps<CardanoEverstakeNativeProductDeps>({
        getCardanoPools: () => Promise.resolve(adaPools),
        getTrezorConnect: mockGetTrezorConnect,
        getTrezorBlockchain: mockGetTrezorBlockchain,
    });

// A device and a backend answering every call of a first stake, so the product runs end to end.
const createScriptedDeps = () => {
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
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() =>
            Promise.resolve(ok({ txid: 'cardanoTxid' })),
        ),
    };
    const composeTransaction = mock<TrezorConnectCoreMethods['cardanoComposeTransaction']>(() =>
        Promise.resolve(ok([composedPlan])),
    );
    // The Connect sign is overloaded, which the typed mock helper cannot represent.
    const signTransaction = jest.fn();
    signTransaction.mockImplementation(() =>
        Promise.resolve(ok({ hash: '00', witnesses: [], serializedTx: SERIALIZED_TX })),
    );
    const connect: Pick<
        TrezorConnectCoreMethods,
        'cardanoComposeTransaction' | 'cardanoSignTransaction'
    > = { cardanoComposeTransaction: composeTransaction, cardanoSignTransaction: signTransaction };

    return {
        ...createMockDeps<CardanoEverstakeNativeProductDeps>({
            getCardanoPools: () => Promise.resolve(adaPools),
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
        }),
        blockchain,
        composeTransaction,
        signTransaction,
    };
};

const createEverstakeProduct = (deps = createDeps()) =>
    createCardanoEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol('ada'),
        provider: everstakeProvider,
        messageSystemFeatures: CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES,
        ...deps,
    });

describe('createCardanoEverstakeNativeProduct', () => {
    it('builds the Everstake product', () => {
        expect(createEverstakeProduct().descriptor.id).toBe('ada:ada:everstake:native');
    });

    it.each([
        { name: 'a provider without a Cardano pool', provider: luganodesProvider },
        { name: 'a provider that is not active', provider: fivebinariesProvider },
    ])('refuses $name', ({ provider }) => {
        expect(() =>
            createCardanoEverstakeNativeProduct({
                networkSymbol: asNetworkSymbol('ada'),
                provider,
                messageSystemFeatures: {},
                ...createDeps(),
            }),
        ).toThrow(`${provider.id} has no ada pool`);
    });

    it('refuses a provider that does not run the default pool', () => {
        const provider: StakingProvider = stakingProviderSchema.parse({
            ...everstakeProvider,
            identities: { ada: [MOCK_CARDANO_EVERSTAKE_OTHER_POOL] },
        });

        expect(() =>
            createCardanoEverstakeNativeProduct({
                networkSymbol: asNetworkSymbol('ada'),
                provider,
                messageSystemFeatures: {},
                ...createDeps(),
            }),
        ).toThrow('everstake does not run the default ada pool');
    });

    it('fetches the product info through the injected client', async () => {
        const deps = createDeps();

        await expect(createEverstakeProduct(deps).fetchProductInfo({})).resolves.toMatchObject({
            rate: 2.06,
            exitPeriodDays: 5,
            targets: [{ address: MOCK_CARDANO_EVERSTAKE_POOL, providerId: 'everstake' }],
        });
        expect(deps.getCardanoPools).toHaveBeenCalledTimes(1);
    });

    it('derives the position of a stake key delegated to its pools only', () => {
        const product = createEverstakeProduct();

        expect(
            product.getPosition({
                account: mockCardanoStakingAccount('everstake'),
                productInfo: null,
                transactions: [],
            }),
        ).toMatchObject({ productId: 'ada:ada:everstake:native', status: 'active' });
        expect(
            product.getPosition({
                account: mockCardanoStakingAccount('fiveBinaries'),
                productInfo: null,
                transactions: [],
            }),
        ).toBeNull();
    });

    it('bounds a stake by the product limits', () => {
        expect(
            createEverstakeProduct().getAmountBounds({
                account: mockStakingAccount({
                    symbol: asNetworkSymbol('ada'),
                    balance: '1000000000',
                }),
                position: null,
                operation: 'stake',
                options: {},
            }),
        ).toEqual({ min: '0', max: '1000000000' });
    });

    it('plans, composes, signs and broadcasts a first stake through the Cardano kit', async () => {
        const deps = createScriptedDeps();
        const product = createEverstakeProduct(deps);
        const account = mockCardanoStakingAccount('notDelegated', {
            addresses: { used: [], unused: [], change: [CHANGE_ADDRESS] },
            utxo: [UTXO],
            availableBalance: '100000000',
        });

        const plan = await product.planOperation({
            account,
            position: null,
            productInfo: null,
            operation: 'stake',
            amount: null,
            options: toCardanoDrepOptions({ kind: 'drep', drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID }),
        });
        const [step] = plan.steps;

        if (step === undefined) {
            throw new Error('The stake plan has no step.');
        }

        const stepParams = { account, plan, step, transactions: [], productInfo: null };
        const composedStep = await product.composeStep({
            ...stepParams,
            customFee: null,
            feeInfo: mockStakingFeeInfo(),
            stepOptions: {},
        });
        const signedStep = await product.signStep({
            ...stepParams,
            composedStep,
            feeLevel: 'normal',
            reportDetails: () => {},
            getTransactions: () => [],
            runOnDevice: mockStakingRunOnDevice({ chunkify: true }),
        });
        const broadcast = await product.broadcastStep({
            ...stepParams,
            composedStep,
            feeLevel: 'normal',
            signedStep,
            isMevProtectionEnabled: true,
        });

        expect(plan.targets).toEqual([
            { address: CARDANO_EVERSTAKE_DEFAULT_POOL_ID, providerId: 'everstake' },
        ]);
        expect(step).toMatchObject({
            review: 'device-only',
            payload: { kind: 'delegate', register: true, drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID },
        });
        expect(deps.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                certificates: [
                    { type: PROTO.CardanoCertificateType.STAKE_REGISTRATION, path: STAKING_PATH },
                    expect.objectContaining({
                        type: PROTO.CardanoCertificateType.STAKE_DELEGATION,
                    }),
                    expect.objectContaining({ type: PROTO.CardanoCertificateType.VOTE_DELEGATION }),
                ],
                withdrawals: [],
                changeAddress: CHANGE_ADDRESS,
            }),
        );
        expect(composedStep.feeLevels.normal).toMatchObject({ type: 'final', fee: '176281' });
        expect(composedStep.outputs).toEqual([{ address: account.descriptor, amount: '97823719' }]);
        expect(deps.signTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                signingMode: PROTO.CardanoTxSigningMode.ORDINARY_TRANSACTION,
                fee: composedPlan.fee,
                ttl: '179245631',
                chunkify: true,
            }),
        );
        expect(signedStep).toMatchObject({
            serializedTx: SERIALIZED_TX,
            details: null,
            signedPayload: { fee: composedPlan.fee, deposit: '2000000', withdrawal: null },
        });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: SERIALIZED_TX,
            coin: 'ada',
            disableAlternativeRPC: false,
        });
        expect(broadcast).toMatchObject({
            txid: 'cardanoTxid',
            pendingTransaction: {
                type: 'self',
                cardanoSpecific: { subtype: 'stake_registration', deposit: '2000000' },
            },
        });
    });

    it('refuses an operation the product does not offer', async () => {
        await expect(
            createEverstakeProduct().planOperation({
                account: mockCardanoStakingAccount('everstake'),
                position: null,
                productInfo: null,
                operation: 'withdraw',
                amount: null,
                options: {},
            }),
        ).rejects.toEqual(new StakingAdapterError('operation-not-supported'));
    });
});
