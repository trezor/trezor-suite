import {
    type GetPositionParams,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingStep,
    type StakingStepOutput,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_STAKING_NOW_SECONDS,
    type TronStakingScenario,
    mockTronStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import {
    buildFreezeBalanceV2Contract,
    buildUnfreezeBalanceV2Contract,
    buildVoteWitnessContract,
    buildWithdrawBalanceContract,
    buildWithdrawExpireUnfreezeContract,
} from '@trezor/network-tron-suite-common';
import { ok } from '@trezor/type-utils';

import { createTronNativeProductDescriptor } from './descriptor';
import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { getTronNativeProductPosition } from './position';
import { type SignTronNativeStepParams, signTronNativeStep } from './sign';
import { type TronStepPayload } from './types';
import { getTronSuperRepresentatives } from './utils';
import { type TronKitDeps, tronUnsignedTxSchema } from '../../../kits/tron/types';
import { luganodesProvider } from '../../../providers/luganodes';
import { p2pProvider } from '../../../providers/p2p';

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const LUGANODES_HEX = '414ce8225c8ea6c8e1e0a483132211610c765fc6df';

const trxSymbol = asNetworkSymbol('trx');

const descriptor = createTronNativeProductDescriptor({
    networkSymbol: trxSymbol,
    messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
});

const superRepresentatives = getTronSuperRepresentatives({
    networkSymbol: trxSymbol,
    providers: [luganodesProvider, p2pProvider],
});

const getPosition = (params: GetPositionParams) =>
    getTronNativeProductPosition({ ...params, descriptor, superRepresentatives });

const createDeps = () => {
    const signTransaction = mock<TrezorConnectCoreMethods['tronSignTransaction']>(() =>
        Promise.resolve(ok({ signature: 'sig', serializedTx: '0a02signed', rawDataHex: '0a02' })),
    );
    const blockchain = {
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: 'https://trx1.trezor.io',
                    name: 'Tron',
                    shortcut: 'trx',
                    testnet: false,
                    version: '1',
                    decimals: 6,
                    network: 'mainnet',
                    blockHeight: 75_000_000,
                    blockHash: '0000000004787c40b1b1a8b4a4f0b3b3d7c9e7a2a1b0c9d8e7f6a5b4c3d2e1f0',
                }),
            ),
        ),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    const connect = {
        tronComposeTransaction: mock<TrezorConnectCoreMethods['tronComposeTransaction']>(() =>
            Promise.resolve(
                ok({
                    rawDataHex: '0a02',
                    ref_block_bytes: '7c40',
                    ref_block_hash: '0000000004787c40',
                    expiration: 1_800_003_600_000,
                    timestamp: 1_800_000_000_000,
                    bandwidth: 282,
                }),
            ),
        ),
        tronSignTransaction: signTransaction,
    };

    return {
        ...createMockDeps<TronKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        blockchain,
        signTransaction,
    };
};

type SignParams = {
    scenario: TronStakingScenario;
    payload: TronStepPayload;
    contract: unknown;
    outputs?: StakingStepOutput[];
};

const sign = (
    { scenario, payload, contract, outputs }: SignParams,
    deps = createDeps(),
    overrides: Partial<SignTronNativeStepParams> = {},
) => {
    const step: StakingStep = {
        id: payload.kind,
        kind: payload.kind,
        awaitConfirmation: false,
        review: 'app-and-device',
        payload,
    };

    const account = mockTronStakingAccount(scenario, {
        descriptor: asAccountDescriptor(DESCRIPTOR),
    });

    return signTronNativeStep(
        {
            getPosition,
            limits: descriptor.limits,
            account,
            plan: mockStakingPlan({ productId: descriptor.id, steps: [step] }),
            step,
            transactions: [],
            productInfo: null,
            composedStep: mockComposedStakingStep({
                // The account's free bandwidth covers the bytes.
                feeLevels: {
                    normal: mockStakingFinalFeeLevel({
                        fee: stakingAmountSchema.parse('0'),
                        totalSpent: stakingAmountSchema.parse('0'),
                    }),
                },
                unsignedTx: tronUnsignedTxSchema.parse({ contract, bandwidth: 282 }),
                ...(outputs === undefined ? {} : { outputs }),
            }),
            feeLevel: 'normal',
            reportDetails: () => {},
            getAccount: () => account,
            getTransactions: () => [],
            runOnDevice: mockStakingRunOnDevice(),
            ...overrides,
        },
        deps,
    );
};

// The account once every unstake batch has unlocked.
const withEveryBatchUnlocked = (scenario: TronStakingScenario) => {
    const account = mockTronStakingAccount(scenario, {
        descriptor: asAccountDescriptor(DESCRIPTOR),
    });
    const { tronResources } = account.misc;

    if (tronResources?.stakingInfo === undefined) {
        throw new Error(`Expected the ${scenario} fixture to carry staking info`);
    }

    const { stakingInfo } = tronResources;

    return {
        ...account,
        misc: {
            ...account.misc,
            tronResources: {
                ...tronResources,
                stakingInfo: {
                    ...stakingInfo,
                    unstakingBatches: stakingInfo.unstakingBatches.map(batch => ({
                        ...batch,
                        expireTime: MOCK_STAKING_NOW_SECONDS - 1,
                    })),
                },
            },
        },
    };
};

const freezeOf = (amount: number): SignParams => ({
    scenario: 'none',
    payload: {
        kind: 'freeze',
        amount: stakingAmountSchema.parse(String(amount)),
        resource: 'bandwidth',
    },
    contract: buildFreezeBalanceV2Contract({
        ownerHex: OWNER_HEX,
        balance: amount,
        resourceType: 'bandwidth',
    }),
});

const unstakeOf = (
    amount: number,
    scenario: TronStakingScenario = 'unstakingPending',
): SignParams => ({
    scenario,
    payload: {
        kind: 'unstake',
        amount: stakingAmountSchema.parse(String(amount)),
        resource: 'energy',
    },
    contract: buildUnfreezeBalanceV2Contract({
        ownerHex: OWNER_HEX,
        balance: amount,
        resourceType: 'energy',
    }),
});

const voteOf = (votes: number, scenario: TronStakingScenario = 'frozenNotVoted'): SignParams => ({
    scenario,
    payload: { kind: 'vote', votes: null },
    contract: buildVoteWitnessContract({
        ownerHex: OWNER_HEX,
        votes: [{ addressHex: LUGANODES_HEX, count: votes }],
    }),
});

const withdrawOf = (
    amount: string,
    scenario: TronStakingScenario = 'unstakingWithdrawable',
): SignParams => ({
    scenario,
    payload: { kind: 'withdraw' },
    contract: buildWithdrawExpireUnfreezeContract({ ownerHex: OWNER_HEX }),
    outputs: [{ address: DESCRIPTOR, amount: stakingAmountSchema.parse(amount) }],
});

const claimOf = (scenario: TronStakingScenario): SignParams => ({
    scenario,
    payload: { kind: 'claim' },
    contract: buildWithdrawBalanceContract({ ownerHex: OWNER_HEX }),
    outputs: [{ address: DESCRIPTOR, amount: stakingAmountSchema.parse('1500000') }],
});

describe('signTronNativeStep', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(MOCK_STAKING_NOW_SECONDS * 1000);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    it.each([
        [
            'a freeze',
            {
                scenario: 'none',
                payload: {
                    kind: 'freeze',
                    amount: stakingAmountSchema.parse('100000000'),
                    resource: 'bandwidth',
                },
                contract: buildFreezeBalanceV2Contract({
                    ownerHex: OWNER_HEX,
                    balance: 100_000_000,
                    resourceType: 'bandwidth',
                }),
            },
        ],
        ['an unstake within what is frozen', unstakeOf(500_000_000)],
        ['a vote within the voting power', voteOf(1000)],
        ['a withdrawal of what has expired', withdrawOf('300000000')],
        ['a claim of the reward', claimOf('votedLuganodes')],
    ] satisfies [string, SignParams][])(
        'signs %s the account still stands behind',
        async (_name, params) => {
            const deps = createDeps();

            await expect(sign(params, deps)).resolves.toMatchObject({ serializedTx: '0a02signed' });
            expect(deps.signTransaction).toHaveBeenCalledTimes(1);
        },
    );

    it.each([
        [
            'an unstake above what is frozen now',
            unstakeOf(500_000_001),
            STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked,
        ],
        [
            'an unstake once the chain holds the most unstakes still unlocking',
            unstakeOf(1_000_000, 'unstakingAtLimit'),
            STAKING_PRODUCT_ERROR_CODES.unstakeLimitReached,
        ],
        [
            'a vote above the voting power the account has now',
            voteOf(501, 'unstakingPending'),
            STAKING_PRODUCT_ERROR_CODES.votesAboveVotingPower,
        ],
        [
            'a withdrawal of an amount that is no longer what has expired',
            withdrawOf('200000000'),
            STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged,
        ],
        [
            'a withdrawal once nothing has expired',
            withdrawOf('300000000', 'unstakingPending'),
            STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw,
        ],
        [
            'a claim once the reward is on cooldown',
            claimOf('rewardsOnCooldown'),
            STAKING_PRODUCT_ERROR_CODES.nothingToClaim,
        ],
    ] satisfies [string, SignParams, string][])(
        'sends %s back to compose before the backend calls',
        async (_name, params, code) => {
            const deps = createDeps();

            await expect(sign(params, deps)).rejects.toMatchObject({ code, isAccountStale: true });
            expect(deps.blockchain.getInfo).not.toHaveBeenCalled();
            expect(deps.signTransaction).not.toHaveBeenCalled();
        },
    );

    it('sends a freeze back to compose once the balance no longer leaves the reserve at the device', async () => {
        const deps = createDeps();
        // The most the 500 TRX account may freeze; 1 sun left the account meanwhile.
        const account = mockTronStakingAccount('none', {
            descriptor: asAccountDescriptor(DESCRIPTOR),
        });

        await expect(
            sign(freezeOf(499_500_000), deps, {
                getAccount: () => ({ ...account, availableBalance: '499999999' }),
            }),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.amountAboveMaximum,
            isAccountStale: true,
        });
        expect(deps.blockchain.getInfo).toHaveBeenCalled();
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });

    it('checks the step again once the device slot opens, on the account as it stands then', async () => {
        const deps = createDeps();

        // Another batch unlocked while the block was read: the withdrawal brings in more than the
        // review showed.
        await expect(
            sign(withdrawOf('300000000'), deps, {
                getAccount: () => withEveryBatchUnlocked('unstakingWithdrawable'),
            }),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged,
            isAccountStale: true,
        });
        expect(deps.blockchain.getInfo).toHaveBeenCalled();
        expect(deps.signTransaction).not.toHaveBeenCalled();
    });
});
