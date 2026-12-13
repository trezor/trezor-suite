import { StakingAdapterError, stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPlan,
    mockStakingSigningDevice,
    mockStakingStep,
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
import {
    ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES,
    type EthereumEverstakePooledStepPayload,
} from './types';
import { type EvmKitDeps, type EvmUnsignedTx } from '../../../kits/evm/types';

const deployment = getEverstakePoolDeployment(asNetworkSymbol('eth'));
const SOURCE = '111';
const amount = stakingAmountSchema.parse('500000000000000000');

type GetAccountInfo = TrezorBlockchainApi['getAccountInfo'];
type AccountInfoResult = Awaited<ReturnType<GetAccountInfo>>;

type CreateDepsParams = {
    scenario?: EthereumStakingScenario;
    isPoolUnavailable?: boolean;
};

// The backend answers the live pool state from the scenario account and the nonce from a fixed
// confirmed nonce; the device signs everything.
const createDeps = ({ scenario = 'active', isPoolUnavailable = false }: CreateDepsParams = {}) => {
    const account = mockEthereumStakingAccount(scenario);
    const blockchain = {
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(() => {
            throw new Error('estimateFee was not expected to be called');
        }),
        getAccountInfo: mock<GetAccountInfo>((params): Promise<AccountInfoResult> => {
            if (params.details === 'tokenBalances' && isPoolUnavailable) {
                return Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' }));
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
    };
};

type SignParams = {
    payload: EthereumEverstakePooledStepPayload;
    deps?: ReturnType<typeof createDeps>;
    unsignedTx?: Partial<EvmUnsignedTx>;
    sdkSource?: string;
};

const sign = ({ payload, deps = createDeps(), unsignedTx, sdkSource = SOURCE }: SignParams) => {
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
            device: mockStakingSigningDevice(),
            chunkify: true,
            reportDetails: () => {},
            getTransactions: () => [],
            isCancelled: () => false,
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
        ).rejects.toEqual(
            new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.unstakeAboveStaked),
        );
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
        ).rejects.toEqual(
            new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.withdrawRequestNotFilled),
        );
        await expect(
            sign({
                payload: { kind: 'withdraw', amount },
                deps: createDeps({ scenario: 'active' }),
            }),
        ).rejects.toEqual(
            new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.nothingToWithdraw),
        );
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
        ).rejects.toEqual(
            new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.withdrawAmountChanged),
        );
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses to sign without the pool state', async () => {
        const poolStateUnavailable = new StakingAdapterError(
            ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.poolStateUnavailable,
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
            ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.calldataMismatch,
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
