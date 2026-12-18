import { mockStakingQueryClient, mockStakingState } from '@suite-common/earn-staking/mocks';
import { type AdaPools } from '@suite-common/earn-staking-api';
import { type StakingProductInfo } from '@suite-common/earn-staking-common';
import {
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { getNetwork } from '@suite-common/wallet-config';
import {
    CARDANO_EVERSTAKE_DREP,
    CARDANO_EVERSTAKE_STAKING_POOL,
} from '@suite-common/wallet-constants';
import {
    type AccountVotingDelegation,
    type VotingDelegationOption,
    poolBech32ToHex,
} from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type CardanoAction,
    type ComposeActionContext,
    type StakeFormState,
    type StakeType,
} from '@suite-common/wallet-types';
import {
    MOCK_CARDANO_EVERSTAKE_OTHER_POOL,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockWalletAccount,
} from '@suite-common/wallet-types/mocks';
import TrezorConnect, { type CardanoCertificate, PROTO } from '@trezor/connect';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    CardanoComposeError,
    type ComposeTransactionThunkDeps,
    composeTransactionThunk,
    getCardanoPoolsFromTargets,
    prepareTxPlan,
} from './stakeFormCardanoActions';

jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: {
            ...actual.default,
            cardanoComposeTransaction: jest.fn(),
        },
    };
});

const cardanoComposeTransactionMock = TrezorConnect.cardanoComposeTransaction as jest.Mock;

const PREDEFINED_DREP_ID = 'drep_always_abstain';
const OTHER_ACCOUNT_KEY = 'other-ada-account-key' as AccountKey;
const NON_EVERSTAKE_POOL_ID = 'pool1pu5jlj4q9w9jlxeu370a3c9myx47md5j5m2str0naunn2q3lkdy';

const CHANGE_ADDRESS = {
    address: 'addr1change',
    path: "m/1852'/1815'/0'/1/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
};

type CreateCardanoAccountProps = {
    drepId: string | null;
    isStakingActive?: boolean;
    poolId?: string | null;
    rewards?: string;
};

const createCardanoAccount = ({
    drepId,
    isStakingActive = true,
    poolId = NON_EVERSTAKE_POOL_ID,
    rewards = '0',
}: CreateCardanoAccountProps): Account =>
    ({
        key: 'ada-account-key',
        index: 0,
        symbol: 'ada',
        networkType: 'cardano',
        descriptor: 'ada-descriptor',
        utxo: [],
        addresses: {
            change: [{ address: 'addr-change', path: "m/1852'/1815'/0'/1/0", transfers: 0 }],
            used: [],
            unused: [],
        },
        misc: {
            staking: {
                address: 'stake-address',
                rewards,
                isActive: isStakingActive,
                poolId,
                drep: drepId === null ? null : { drep_id: drepId },
            },
        },
    }) as unknown as Account;

const migratePool = (account: Account, votingDelegation: AccountVotingDelegation) =>
    prepareTxPlan({ account, action: 'delegate', cardanoPools: [], votingDelegation });

const getCertificateTypes = (txData: Awaited<ReturnType<typeof prepareTxPlan>>) =>
    txData?.certificates.map(certificate => certificate.type);

const cardanoPools: AdaPools['pools'] = [];

const mockNeverStakedAccount = (): Account =>
    mockWalletAccount(
        {
            symbol: asNetworkSymbol('ada'),
            addresses: { change: [CHANGE_ADDRESS], used: [], unused: [] },
            utxo: [],
        },
        { misc: { staking: { isActive: false } } },
    );

const mockComposeSuccess = () => {
    cardanoComposeTransactionMock.mockResolvedValue({
        success: true,
        payload: [{ type: 'final', fee: '174301', deposit: '2000000' }],
    });
};

const mockComposeError = (error: string) => {
    cardanoComposeTransactionMock.mockResolvedValue({
        success: true,
        payload: [{ type: 'error', error }],
    });
};

const getVoteDelegationCertificate = () => {
    const [params] = cardanoComposeTransactionMock.mock.calls.at(-1) ?? [];

    return params?.certificates?.find(
        (certificate: CardanoCertificate) =>
            certificate.type === PROTO.CardanoCertificateType.VOTE_DELEGATION,
    );
};

const createStakeReadyAccount = () =>
    mockWalletAccount(
        {
            symbol: asNetworkSymbol('ada'),
            index: 0,
            balance: '10000000',
            availableBalance: '10000000',
            utxo: [],
            addresses: {
                change: [
                    {
                        address: 'addr1_change',
                        path: "m/1852'/1815'/0'/1/0",
                        transfers: 0,
                        balance: '0',
                        sent: '0',
                        received: '0',
                    },
                ],
                used: [],
                unused: [],
            },
        },
        { misc: { staking: { address: 'stake1_address', rewards: '1000000' } } },
    );

const STAKE_READY_ACCOUNT_KEY = createStakeReadyAccount().key;

const prepare = (
    action: CardanoAction,
    votingDelegation?: AccountVotingDelegation,
    account: Account = createStakeReadyAccount(),
) =>
    prepareTxPlan({
        account,
        action,
        cardanoPools: [],
        votingDelegation,
    });

const CUSTOM_DREP_BECH32 = 'drep14w46h2at4w46h2at4w46h2at4w46h2at4w46h2at4w46kxzm6ac';
const CUSTOM_DREP_HEX = 'abababababababababababababababababababababababababababab';
const DREP_HASH = '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39';
const DREP_UNSUPPORTED_HEADER = 'drep1qfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgzsugcp';

describe('prepareTxPlan', () => {
    beforeEach(() => {
        cardanoComposeTransactionMock.mockReset();

        jest.mocked(TrezorConnect.cardanoComposeTransaction).mockResolvedValue({
            success: true,
            payload: [{ type: 'final' }],
        } as unknown as Awaited<ReturnType<typeof TrezorConnect.cardanoComposeTransaction>>);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('composes a delegation for an account that has no staking address and no rewards yet', async () => {
        mockComposeSuccess();

        const result = await prepareTxPlan({
            account: mockNeverStakedAccount(),
            action: 'delegate',
            cardanoPools,
        });

        expect(result?.txPlan).toEqual({ type: 'final', fee: '174301', deposit: '2000000' });
        expect(cardanoComposeTransactionMock).toHaveBeenCalledTimes(1);
        expect(cardanoComposeTransactionMock.mock.calls[0][0].certificates).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    type: PROTO.CardanoCertificateType.STAKE_REGISTRATION,
                }),
                expect.objectContaining({
                    type: PROTO.CardanoCertificateType.STAKE_DELEGATION,
                }),
            ]),
        );
    });

    it('rejects with the error code only, so a rejected payload cannot leave the device', async () => {
        const utxoAddress = 'addr1q9utxo';
        cardanoComposeTransactionMock.mockResolvedValue({
            success: false,
            error: {
                code: 'Failure_UnknownCode',
                message: `Invalid parameter "account.utxo" (= [{"address":"${utxoAddress}"}]): Expected string`,
            },
        });

        const rejection = await prepareTxPlan({
            account: mockNeverStakedAccount(),
            action: 'delegate',
            cardanoPools,
        }).catch((error: unknown) => error);

        expect(rejection).toBeInstanceOf(CardanoComposeError);
        expect(rejection).toMatchObject({ code: 'Failure_UnknownCode' });
        expect((rejection as Error).message).not.toContain(utxoAddress);
    });

    it('does not compose a withdrawal when there is nothing to withdraw', async () => {
        mockComposeSuccess();

        const result = await prepareTxPlan({
            account: mockNeverStakedAccount(),
            action: 'withdrawal',
            cardanoPools,
        });

        expect(result).toBeNull();
        expect(cardanoComposeTransactionMock).not.toHaveBeenCalled();
    });

    it('does not compose a withdrawal for an account with rewards but no DRep delegation', async () => {
        mockComposeSuccess();

        const result = await prepareTxPlan({
            account: createCardanoAccount({ drepId: null, rewards: '1000000' }),
            action: 'withdrawal',
            cardanoPools,
        });

        expect(result).toBeNull();
        expect(cardanoComposeTransactionMock).not.toHaveBeenCalled();
    });

    it('does not compose a deregistration that would withdraw rewards without a DRep delegation', async () => {
        mockComposeSuccess();

        const result = await prepareTxPlan({
            account: createCardanoAccount({ drepId: null, rewards: '1000000' }),
            action: 'deregister',
            cardanoPools,
        });

        expect(result).toBeNull();
        expect(cardanoComposeTransactionMock).not.toHaveBeenCalled();
    });

    it('composes a deregistration without rewards even when there is no DRep delegation', async () => {
        mockComposeSuccess();

        await prepareTxPlan({
            account: createCardanoAccount({ drepId: null, rewards: '0' }),
            action: 'deregister',
            cardanoPools,
        });

        expect(cardanoComposeTransactionMock).toHaveBeenCalledTimes(1);
    });

    it('composes a withdrawal for an account with rewards that votes for a DRep', async () => {
        mockComposeSuccess();

        await prepareTxPlan({
            account: createCardanoAccount({ drepId: PREDEFINED_DREP_ID, rewards: '1000000' }),
            action: 'withdrawal',
            cardanoPools,
        });

        expect(cardanoComposeTransactionMock).toHaveBeenCalledTimes(1);
    });

    it('composes no vote delegation certificate when the current delegation is kept, so a predefined DRep survives a pool migration', async () => {
        const account = createCardanoAccount({ drepId: PREDEFINED_DREP_ID });

        const certificateTypes = getCertificateTypes(
            await migratePool(account, { accountKey: account.key, option: { type: 'current' } }),
        );

        expect(certificateTypes).not.toContain(PROTO.CardanoCertificateType.VOTE_DELEGATION);
        expect(certificateTypes).toContain(PROTO.CardanoCertificateType.STAKE_DELEGATION);
    });

    it('adds a pool to a registered stake key without replacing its vote', async () => {
        const account = createCardanoAccount({ drepId: PREDEFINED_DREP_ID, poolId: null });

        const certificateTypes = getCertificateTypes(
            await migratePool(account, { accountKey: account.key, option: { type: 'current' } }),
        );

        expect(certificateTypes).toEqual([PROTO.CardanoCertificateType.STAKE_DELEGATION]);
    });

    it('composes a vote delegation certificate for the Everstake option', async () => {
        const account = createCardanoAccount({ drepId: PREDEFINED_DREP_ID });

        const certificateTypes = getCertificateTypes(
            await migratePool(account, { accountKey: account.key, option: { type: 'everstake' } }),
        );

        expect(certificateTypes).toContain(PROTO.CardanoCertificateType.VOTE_DELEGATION);
    });

    it('registers the key and delegates the vote when an inactive account reports a stale vote', async () => {
        const account = createCardanoAccount({
            drepId: PREDEFINED_DREP_ID,
            isStakingActive: false,
            poolId: null,
        });

        const certificateTypes = getCertificateTypes(
            await migratePool(account, { accountKey: account.key, option: { type: 'current' } }),
        );

        expect(certificateTypes).toEqual([
            PROTO.CardanoCertificateType.STAKE_REGISTRATION,
            PROTO.CardanoCertificateType.STAKE_DELEGATION,
            PROTO.CardanoCertificateType.VOTE_DELEGATION,
        ]);
    });

    it('builds nothing for a vote delegation that keeps the current delegation, leaving nothing to sign', async () => {
        const account = createCardanoAccount({ drepId: PREDEFINED_DREP_ID });

        const txData = await prepareTxPlan({
            account,
            action: 'voteDelegate',
            cardanoPools: [],
            votingDelegation: { accountKey: account.key, option: { type: 'current' } },
        });

        expect(txData).toBeNull();
        expect(TrezorConnect.cardanoComposeTransaction).not.toHaveBeenCalled();
    });

    describe.each(['delegate', 'voteDelegate'] as const)('%s', action => {
        it.each(['not-a-drep', '', CARDANO_EVERSTAKE_DREP.hex, DREP_UNSUPPORTED_HEADER])(
            'returns null without composing when the custom drepId %p is invalid',
            async drepId => {
                await expect(
                    prepare(action, {
                        accountKey: STAKE_READY_ACCOUNT_KEY,
                        option: { type: 'another_drep', drepId },
                    }),
                ).resolves.toBeNull();
                expect(cardanoComposeTransactionMock).not.toHaveBeenCalled();
            },
        );

        it('encodes a confirmed no-confidence option without treating it as a custom DRep', async () => {
            await prepare(action, {
                accountKey: STAKE_READY_ACCOUNT_KEY,
                option: { type: 'no_confidence' },
            });

            expect(getVoteDelegationCertificate()?.dRep).toEqual({
                type: PROTO.CardanoDRepType.NO_CONFIDENCE,
                keyHash: undefined,
                scriptHash: undefined,
            });
        });

        it('delegates the vote to the custom DRep when the drepId is valid', async () => {
            await prepare(action, {
                accountKey: STAKE_READY_ACCOUNT_KEY,
                option: { type: 'another_drep', drepId: CUSTOM_DREP_BECH32 },
            });

            expect(getVoteDelegationCertificate()?.dRep).toEqual({
                type: PROTO.CardanoDRepType.KEY_HASH,
                keyHash: CUSTOM_DREP_HEX,
                scriptHash: undefined,
            });
        });

        it.each([
            [
                'an amended CIP-105 key hash',
                'drep_vkh1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknjat06vr',
                { type: PROTO.CardanoDRepType.KEY_HASH, keyHash: DREP_HASH, scriptHash: undefined },
            ],
            [
                'a CIP-129 key hash',
                'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp',
                { type: PROTO.CardanoDRepType.KEY_HASH, keyHash: DREP_HASH, scriptHash: undefined },
            ],
            [
                'a CIP-105 script hash',
                'drep_script1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknj5wf0ec',
                {
                    type: PROTO.CardanoDRepType.SCRIPT_HASH,
                    keyHash: undefined,
                    scriptHash: DREP_HASH,
                },
            ],
            [
                'a CIP-129 script hash',
                'drep1ydpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsjaelx',
                {
                    type: PROTO.CardanoDRepType.SCRIPT_HASH,
                    keyHash: undefined,
                    scriptHash: DREP_HASH,
                },
            ],
        ])('delegates the vote to a custom DRep given as %s', async (_, drepId, dRep) => {
            await prepare(action, {
                accountKey: STAKE_READY_ACCOUNT_KEY,
                option: { type: 'another_drep', drepId },
            });

            expect(getVoteDelegationCertificate()?.dRep).toEqual(dRep);
        });

        it('delegates the vote to Everstake for the Everstake option', async () => {
            await prepare(action, {
                accountKey: STAKE_READY_ACCOUNT_KEY,
                option: { type: 'everstake' },
            });

            expect(getVoteDelegationCertificate()?.dRep).toEqual({
                type: PROTO.CardanoDRepType.KEY_HASH,
                keyHash: CARDANO_EVERSTAKE_DREP.hex,
                scriptHash: undefined,
            });
        });

        it.each([
            { accountKey: STAKE_READY_ACCOUNT_KEY, option: { type: 'abstain' } } as const,
            undefined,
        ])('delegates the vote as abstain for %p', async votingDelegation => {
            await prepare(action, votingDelegation);

            expect(getVoteDelegationCertificate()?.dRep).toEqual({
                type: PROTO.CardanoDRepType.ABSTAIN,
                keyHash: undefined,
                scriptHash: undefined,
            });
        });
    });

    describe.each(['deregister', 'withdrawal'] as const)('%s', action => {
        it('composes despite an invalid custom drepId', async () => {
            const account = createCardanoAccount({
                drepId: PREDEFINED_DREP_ID,
                rewards: '1000000',
            });

            await expect(
                prepare(
                    action,
                    {
                        accountKey: account.key,
                        option: { type: 'another_drep', drepId: 'not-a-drep' },
                    },
                    account,
                ),
            ).resolves.not.toBeNull();
            expect(getVoteDelegationCertificate()).toBeUndefined();
        });
    });

    describe('a selection confirmed for another account', () => {
        const abstainDrep = {
            type: PROTO.CardanoDRepType.ABSTAIN,
            keyHash: undefined,
            scriptHash: undefined,
        };

        it("delegates the vote as abstain instead of keeping this account's live delegation", async () => {
            const account = createCardanoAccount({ drepId: PREDEFINED_DREP_ID });

            const certificateTypes = getCertificateTypes(
                await migratePool(account, {
                    accountKey: OTHER_ACCOUNT_KEY,
                    option: { type: 'current' },
                }),
            );

            expect(certificateTypes).toContain(PROTO.CardanoCertificateType.VOTE_DELEGATION);
            expect(getVoteDelegationCertificate()?.dRep).toEqual(abstainDrep);
        });

        it.each(['delegate', 'voteDelegate'] as const)(
            'delegates the %s vote as abstain instead of its custom DRep',
            async action => {
                await prepare(action, {
                    accountKey: OTHER_ACCOUNT_KEY,
                    option: { type: 'another_drep', drepId: CUSTOM_DREP_BECH32 },
                });

                expect(getVoteDelegationCertificate()?.dRep).toEqual(abstainDrep);
            },
        );

        it('composes as abstain instead of failing on its invalid custom drepId', async () => {
            await expect(
                prepare('delegate', {
                    accountKey: OTHER_ACCOUNT_KEY,
                    option: { type: 'another_drep', drepId: 'not-a-drep' },
                }),
            ).resolves.not.toBeNull();
            expect(getVoteDelegationCertificate()?.dRep).toEqual(abstainDrep);
        });
    });
});

const ADA_EVERSTAKE_PRODUCT = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('ada'),
    type: 'native',
    operations: ['stake', 'unstake', 'claim', 'vote'],
    options: [],
});

const everstakeTarget = (address: string, saturation: number) => ({
    address,
    providerId: ADA_EVERSTAKE_PRODUCT.providerId,
    name: 'Everstake',
    rate: 2.4,
    saturation,
});

describe('getCardanoPoolsFromTargets', () => {
    it('maps the rated targets to the pool shape and leaves an unrated one out', () => {
        expect(
            getCardanoPoolsFromTargets([
                everstakeTarget(MOCK_CARDANO_EVERSTAKE_POOL, 80),
                { ...everstakeTarget(MOCK_CARDANO_EVERSTAKE_OTHER_POOL, 40), saturation: null },
            ]),
        ).toEqual([{ id: MOCK_CARDANO_EVERSTAKE_POOL, apy: 2.4, saturation: 80 }]);
    });
});

describe('composeTransactionThunk', () => {
    type ThunkState = ReturnType<Parameters<ReturnType<typeof composeTransactionThunk>>[1]>;

    const network = getNetwork('ada');

    const compose = (
        account: Account,
        option: VotingDelegationOption,
        selectedFee: StakeFormState['selectedFee'] = 'normal',
        stakeType: StakeType = 'change-delegate',
        productInfo?: StakingProductInfo,
    ) => {
        const formValues = {
            ...getStakeFormsDefaultValues({
                address: account.descriptor,
                stakeType,
            }),
            selectedFee,
            feePerUnit: '50',
        } as unknown as StakeFormState;
        const formState: ComposeActionContext = {
            account,
            network,
            feeInfo: {
                blockHeight: 1,
                blockTime: 20,
                minFee: 1,
                maxFee: 100,
                minPriorityFee: 0,
                levels: [{ label: 'normal', feePerUnit: '44', blocks: -1 }],
            },
        };
        const state = {
            wallet: {
                stake: {
                    votingDelegation: { accountKey: account.key, option },
                    data: { data: {} },
                },
                blockchain: {},
            },
            earn: { staking: mockStakingState({ descriptors: [ADA_EVERSTAKE_PRODUCT] }) },
        } as unknown as ThunkState;
        const extra: ComposeTransactionThunkDeps = {
            services: {
                queryClient: mockStakingQueryClient({
                    productInfo:
                        productInfo === undefined
                            ? {}
                            : { [ADA_EVERSTAKE_PRODUCT.id]: productInfo },
                }),
            },
        };

        return composeTransactionThunk(formValues, formState)(jest.fn(), () => state, extra);
    };

    const getDelegationPool = () => {
        const [params] = cardanoComposeTransactionMock.mock.calls.at(-1) ?? [];

        return params?.certificates?.find(
            (certificate: CardanoCertificate) =>
                certificate.type === PROTO.CardanoCertificateType.STAKE_DELEGATION,
        )?.pool;
    };

    beforeEach(() => {
        cardanoComposeTransactionMock.mockReset();
    });

    it('delegates a first stake to the least saturated Everstake pool the product info caches', async () => {
        mockComposeSuccess();

        await compose(
            createStakeReadyAccount(),
            { type: 'abstain' },
            'normal',
            'stake',
            mockStakingProductInfo({
                targets: [
                    everstakeTarget(MOCK_CARDANO_EVERSTAKE_POOL, 80),
                    everstakeTarget(MOCK_CARDANO_EVERSTAKE_OTHER_POOL, 40),
                ],
            }),
        );

        expect(getDelegationPool()).toBe(poolBech32ToHex(MOCK_CARDANO_EVERSTAKE_OTHER_POOL));
    });

    it('moves a delegation on a pool the bundled identities do not list to the least saturated bundled pool', async () => {
        mockComposeSuccess();

        await compose(
            createCardanoAccount({ drepId: PREDEFINED_DREP_ID }),
            { type: 'abstain' },
            'normal',
            'stake',
            mockStakingProductInfo({
                targets: [
                    everstakeTarget(MOCK_CARDANO_EVERSTAKE_POOL, 80),
                    everstakeTarget(MOCK_CARDANO_EVERSTAKE_OTHER_POOL, 40),
                ],
            }),
        );

        expect(getDelegationPool()).toBe(poolBech32ToHex(MOCK_CARDANO_EVERSTAKE_OTHER_POOL));
    });

    it('delegates a first stake to the default Everstake pool while no product info is cached', async () => {
        mockComposeSuccess();

        await compose(createStakeReadyAccount(), { type: 'abstain' }, 'normal', 'stake');

        expect(getDelegationPool()).toBe(CARDANO_EVERSTAKE_STAKING_POOL.hex);
    });

    it.each([
        [
            'UTXO_BALANCE_INSUFFICIENT',
            {
                type: 'error',
                error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                errorMessage: {
                    id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                    values: { networkDisplaySymbol: 'ADA' },
                },
            },
        ],
        [
            'UTXO_NOT_FRAGMENTED_ENOUGH',
            {
                type: 'error',
                error: 'TR_GENERIC_ERROR_TITLE',
                errorMessage: { id: 'TR_GENERIC_ERROR_TITLE' },
            },
        ],
    ])(
        'turns the coin selection failure %s into an error level the form can show',
        async (error, expectedLevel) => {
            mockComposeError(error);

            const levels = await compose(createStakeReadyAccount(), { type: 'abstain' });

            expect(levels?.normal).toEqual(expectedLevel);
        },
    );

    it.each(['utxo', 'addresses'] as const)(
        'offers a retry when change-delegate cannot prepare a plan without %s',
        async field => {
            const account = createStakeReadyAccount();
            delete account[field];

            const levels = await compose(account, { type: 'abstain' });

            expect(levels?.normal).toMatchObject({
                type: 'error',
                error: 'TR_GENERIC_ERROR_TITLE',
            });
        },
    );

    it('leaves the form idle while a custom voting preference is incomplete', async () => {
        await expect(
            compose(createStakeReadyAccount(), { type: 'another_drep', drepId: '' }),
        ).resolves.toBeUndefined();
        expect(cardanoComposeTransactionMock).not.toHaveBeenCalled();
    });

    it('keeps the selected custom fee level in the error levels, so the form never waits for a missing level', async () => {
        mockComposeError('UTXO_BALANCE_INSUFFICIENT');

        const levels = await compose(createStakeReadyAccount(), { type: 'abstain' }, 'custom');

        expect(levels).toEqual({
            normal: expect.objectContaining({ type: 'error' }),
            custom: expect.objectContaining({ type: 'error' }),
        });
    });

    it('composes the selected custom fee level alongside the predefined ones', async () => {
        mockComposeSuccess();

        const levels = await compose(createStakeReadyAccount(), { type: 'abstain' }, 'custom');

        expect(levels).toEqual({
            normal: expect.objectContaining({ type: 'final', fee: '174301' }),
            custom: expect.objectContaining({ type: 'final', fee: '174301' }),
        });
    });

    // Recurring bug: https://github.com/trezor/trezor-suite/issues/23004
    it('stakes only the available balance when the account also has unclaimed rewards', async () => {
        const fee = '174301';
        cardanoComposeTransactionMock.mockResolvedValue({
            success: true,
            payload: [{ type: 'final', fee, totalSpent: fee }],
        });
        const accountWithRewards: Account = {
            ...createStakeReadyAccount(),
            balance: '11000000',
            availableBalance: '10000000',
        };

        const levels = await compose(accountWithRewards, { type: 'abstain' }, 'normal', 'stake');

        expect(levels?.normal).toEqual(expect.objectContaining({ type: 'final', fee }));
    });

    it('returns nothing when the current delegation is kept, as there is nothing to compose', async () => {
        const levels = await compose(createCardanoAccount({ drepId: PREDEFINED_DREP_ID }), {
            type: 'current',
        });

        expect(levels).toBeUndefined();
        expect(cardanoComposeTransactionMock).not.toHaveBeenCalled();
    });
});
