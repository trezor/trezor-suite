import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingTransaction,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPlan,
    mockStakingRunOnDevice,
    mockStakingStep,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import {
    type EthereumStakingScenario,
    mockEthereumStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { buildEverstakeContractCall } from './compose';
import { getEverstakePoolDeployment } from './deployments';
import { signEthereumEverstakePooledStep } from './sign';
import { type EthereumEverstakePooledStepPayload } from './types';
import { type EvmKitDeps, type EvmUnsignedTx } from '../../../kits/evm/types';

const deployment = getEverstakePoolDeployment(asNetworkSymbol('eth'));
const SOURCE = '111';
const amount = stakingAmountSchema.parse('500000000000000000');

type GetAccountInfo = TrezorBlockchainApi['getAccountInfo'];
type AccountInfoResult = Awaited<ReturnType<GetAccountInfo>>;

type CreateDepsParams = {
    scenario?: EthereumStakingScenario;
    isPoolUnavailable?: boolean;
    /** The account's transactions; the sign reads them as they are when it asks. */
    transactions?: StakingTransaction[];
    /** A transaction the account syncs while the pool request is in flight. */
    syncedDuringPoolLookup?: StakingTransaction;
};

// The backend answers the live pool state from the scenario account and the nonce from a fixed
// confirmed nonce; the device signs everything.
const createDeps = ({
    scenario = 'active',
    isPoolUnavailable = false,
    transactions = [],
    syncedDuringPoolLookup,
}: CreateDepsParams = {}) => {
    const account = mockEthereumStakingAccount(scenario);
    const blockchain = {
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(() => {
            throw new Error('estimateFee was not expected to be called');
        }),
        getAccountInfo: mock<GetAccountInfo>((params): Promise<AccountInfoResult> => {
            if (params.details === 'tokenBalances' && isPoolUnavailable) {
                return Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' }));
            }

            if (params.details === 'tokenBalances' && syncedDuringPoolLookup !== undefined) {
                transactions.push(syncedDuringPoolLookup);
            }

            return Promise.resolve(
                ok({
                    descriptor: account.descriptor,
                    balance: account.balance,
                    availableBalance: account.availableBalance,
                    empty: false,
                    history: { total: 1, unconfirmed: 0 },
                    misc: { ...account.misc, confirmedNonce: '7' },
                }),
            );
        }),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() => {
            throw new Error('pushTransaction was not expected to be called');
        }),
    };
    const connect = {
        ethereumSignTransaction: mock<TrezorConnectCoreMethods['ethereumSignTransaction']>(() =>
            Promise.resolve(ok({ v: '0x0', r: '0x1', s: '0x2', serializedTx: '0xsigned' })),
        ),
    };

    return {
        ...createMockDeps<EvmKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        account,
        blockchain,
        connect,
        transactions,
    };
};

// A pending Everstake call the account signed: stake, unstake or claimWithdrawRequest.
const EVERSTAKE_METHOD_IDS = {
    stake: '0x3a29dbae',
    unstake: '0x76ec871c',
    withdraw: '0x33986ffa',
} as const;

const STRANGER = '0x0000000000000000000000000000000000000001';

const pendingEverstakeTransaction = (
    kind: keyof typeof EVERSTAKE_METHOD_IDS,
    nonce: number,
    sender: string = mockEthereumStakingAccount('active').descriptor,
) =>
    mockStakingTransaction({
        txid: `${kind}-pending-${nonce}`,
        blockHeight: undefined,
        ethereumSpecific: {
            status: -1,
            nonce,
            gasLimit: 300_000,
            parsedData: { methodId: EVERSTAKE_METHOD_IDS[kind], name: 'staking' },
        },
        details: {
            vin: [{ n: 0, isAddress: true, addresses: [sender] }],
            vout: [
                {
                    n: 0,
                    isAddress: true,
                    addresses: [
                        kind === 'withdraw' ? deployment.accountingAddress : deployment.poolAddress,
                    ],
                },
            ],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
    });

// The pool of the scenario account as the app holds it once the device slot opens.
const withPool = (account: StakingAccount, pool: Record<string, string>): StakingAccount => ({
    ...account,
    misc: {
        ...account.misc,
        stakingPools: account.misc?.stakingPools?.map(stakingPool => ({ ...stakingPool, ...pool })),
    },
});

type SignParams = {
    payload: EthereumEverstakePooledStepPayload;
    deps?: ReturnType<typeof createDeps>;
    unsignedTx?: Partial<EvmUnsignedTx>;
    sdkSource?: string;
    /** The account once the device slot opens; the one the signing started from otherwise. */
    accountWhenDeviceFree?: StakingAccount;
};

const sign = ({
    payload,
    deps = createDeps(),
    unsignedTx,
    sdkSource = SOURCE,
    accountWhenDeviceFree,
}: SignParams) => {
    const call = buildEverstakeContractCall({ payload, deployment, sdkSource: SOURCE });
    const composedStep = mockComposedStakingStep({
        unsignedTx: { ...call, chainId: 1, ...unsignedTx },
    });

    return signEthereumEverstakePooledStep(
        {
            account: deps.account,
            plan: mockStakingPlan({ operation: payload.kind }),
            step: mockStakingStep({ id: payload.kind, kind: payload.kind, payload }),
            transactions: [],
            productInfo: null,
            composedStep,
            feeLevel: 'normal',
            reportDetails: () => {},
            getAccount: () => accountWhenDeviceFree ?? deps.account,
            getTransactions: () => deps.transactions,
            runOnDevice: mockStakingRunOnDevice({ chunkify: true }),
            deployment,
            sdkSource,
        },
        deps,
    );
};

const liveStateCalls = (deps: ReturnType<typeof createDeps>) =>
    deps.blockchain.getAccountInfo.mock.calls.filter(
        ([params]) => params.details === 'tokenBalances',
    );

// A pool that moved since the plan: the engine refreshes the account and the form plans again.
const staleError = (code: string) => ({ code, isAccountStale: true });

describe('signEthereumEverstakePooledStep', () => {
    it('signs a stake after checking its calldata, without reading the pool', async () => {
        const deps = createDeps();

        await expect(sign({ payload: { kind: 'stake', amount }, deps })).resolves.toMatchObject({
            details: { kind: 'ethereum', nonce: '7' },
        });
        expect(liveStateCalls(deps)).toHaveLength(0);
        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledTimes(1);
    });

    it('reads the pool before signing an unstake and refuses more than is staked', async () => {
        const deps = createDeps();

        await expect(sign({ payload: { kind: 'unstake', amount }, deps })).resolves.toBeDefined();
        expect(liveStateCalls(deps)).toEqual([
            [
                {
                    coin: 'eth',
                    identity: deps.account.deviceState,
                    details: 'tokenBalances',
                    descriptor: deps.account.descriptor,
                },
            ],
        ]);

        const tooMuch = createDeps();

        await expect(
            sign({
                payload: {
                    kind: 'unstake',
                    amount: stakingAmountSchema.parse('2050000000000000001'),
                },
                deps: tooMuch,
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked));
        expect(tooMuch.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('signs a withdrawal only once the request is filled in full', async () => {
        await expect(
            sign({
                payload: { kind: 'withdraw', amount },
                deps: createDeps({ scenario: 'claimable' }),
            }),
        ).resolves.toBeDefined();
        await expect(
            sign({
                payload: { kind: 'withdraw', amount },
                deps: createDeps({ scenario: 'partiallyClaimable' }),
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.withdrawRequestNotFilled));
        await expect(
            sign({
                payload: { kind: 'withdraw', amount },
                deps: createDeps({ scenario: 'active' }),
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw));
    });

    it('refuses a withdrawal whose claimable amount changed since the plan', async () => {
        const deps = createDeps({ scenario: 'claimable' });

        await expect(
            sign({
                payload: {
                    kind: 'withdraw',
                    amount: stakingAmountSchema.parse('400000000000000000'),
                },
                deps,
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged));
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses an unstake once another Everstake transaction went pending during the checks', async () => {
        // 2.05 ETH staked, a 1.5 ETH unstake composed, and another 1.5 ETH unstake synced while
        // the pool request is in flight: the pool still covers both, the position no longer does.
        const deps = createDeps({
            syncedDuringPoolLookup: pendingEverstakeTransaction('unstake', 7),
        });

        await expect(
            sign({
                payload: {
                    kind: 'unstake',
                    amount: stakingAmountSchema.parse('1500000000000000000'),
                },
                deps,
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable));
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses an unstake once the stake shrank while it waited for the device', async () => {
        // 2.05 ETH staked, a 1.5 ETH unstake composed, and another 1.5 ETH unstake mined during
        // the nonce lookup: the backend answered before it, the account holds 0.55 ETH by the
        // time the slot opens, and a smaller unstake is still offered.
        const deps = createDeps();

        await expect(
            sign({
                payload: {
                    kind: 'unstake',
                    amount: stakingAmountSchema.parse('1500000000000000000'),
                },
                deps,
                accountWhenDeviceFree: withPool(deps.account, {
                    autocompoundBalance: '550000000000000000',
                }),
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked));
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses a withdrawal whose claimable amount changed while it waited for the device', async () => {
        const deps = createDeps({ scenario: 'claimable' });

        await expect(
            sign({
                payload: { kind: 'withdraw', amount },
                deps,
                accountWhenDeviceFree: withPool(deps.account, {
                    withdrawTotalAmount: '600000000000000000',
                    claimableAmount: '600000000000000000',
                }),
            }),
        ).rejects.toMatchObject(staleError(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged));
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses a withdrawal while another withdrawal is pending', async () => {
        const deps = createDeps({
            scenario: 'claimable',
            transactions: [pendingEverstakeTransaction('withdraw', 7)],
        });

        await expect(sign({ payload: { kind: 'withdraw', amount }, deps })).rejects.toMatchObject(
            staleError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable),
        );
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('signs a stake beside pending ones, a first stake included', async () => {
        // The pending stake took nonce 7, so this one gets 8; a stranger's at 7 says nothing.
        const beside = createDeps({ transactions: [pendingEverstakeTransaction('stake', 7)] });
        const strangers = createDeps({
            transactions: [pendingEverstakeTransaction('stake', 7, STRANGER)],
        });
        const first = createDeps({ scenario: 'none' });

        await expect(
            sign({ payload: { kind: 'stake', amount }, deps: beside }),
        ).resolves.toMatchObject({ details: { kind: 'ethereum', nonce: '8' } });
        await expect(
            sign({ payload: { kind: 'stake', amount }, deps: strangers }),
        ).resolves.toMatchObject({ details: { kind: 'ethereum', nonce: '7' } });
        await expect(
            sign({ payload: { kind: 'stake', amount }, deps: first }),
        ).resolves.toBeDefined();
    });

    it('refuses to sign without the pool state', async () => {
        const poolStateUnavailable = new StakingAdapterError(
            STAKING_PRODUCT_ERROR_CODES.poolStateUnavailable,
        );

        await expect(
            sign({
                payload: { kind: 'unstake', amount },
                deps: createDeps({ isPoolUnavailable: true }),
            }),
        ).rejects.toEqual(poolStateUnavailable);
        await expect(
            sign({ payload: { kind: 'unstake', amount }, deps: createDeps({ scenario: 'none' }) }),
        ).rejects.toEqual(poolStateUnavailable);
    });

    it('refuses calldata that is not the plan, before asking anyone', async () => {
        const calldataMismatch = new StakingAdapterError(
            STAKING_PRODUCT_ERROR_CODES.calldataMismatch,
        );
        const otherSource = createDeps();
        const otherAmount = createDeps();
        const otherContract = createDeps();
        const otherStakeValue = createDeps();
        const unstakeWithValue = createDeps();

        await expect(
            sign({ payload: { kind: 'stake', amount }, deps: otherSource, sdkSource: '1' }),
        ).rejects.toEqual(calldataMismatch);
        await expect(
            sign({
                payload: { kind: 'unstake', amount },
                deps: otherAmount,
                unsignedTx: {
                    data: buildEverstakeContractCall({
                        payload: { kind: 'unstake', amount: stakingAmountSchema.parse('1') },
                        deployment,
                        sdkSource: SOURCE,
                    }).data,
                },
            }),
        ).rejects.toEqual(calldataMismatch);
        await expect(
            sign({
                payload: { kind: 'withdraw', amount },
                deps: otherContract,
                unsignedTx: { to: deployment.poolAddress },
            }),
        ).rejects.toEqual(calldataMismatch);
        await expect(
            sign({
                payload: { kind: 'stake', amount },
                deps: otherStakeValue,
                unsignedTx: { value: stakingAmountSchema.parse('1') },
            }),
        ).rejects.toEqual(calldataMismatch);
        await expect(
            sign({
                payload: { kind: 'unstake', amount },
                deps: unstakeWithValue,
                unsignedTx: { value: amount },
            }),
        ).rejects.toEqual(calldataMismatch);
        [otherSource, otherAmount, otherContract, otherStakeValue, unstakeWithValue].forEach(
            deps => {
                expect(deps.blockchain.getAccountInfo).not.toHaveBeenCalled();
                expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
            },
        );
    });
});
