import {
    type ComposeStepParams,
    type GetPositionParams,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingPlan,
    type StakingStep,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingFeeInfo, mockStakingPlan } from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_STAKING_NOW_SECONDS,
    MOCK_TRON_LUGANODES_SR,
    MOCK_TRON_P2P_ORG_SR,
    type TronStakingScenario,
    mockTronStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import { composeTronNativeStep } from './compose';
import { createTronNativeProductDescriptor } from './descriptor';
import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { toTronVoteOptions } from './options';
import { getTronNativeProductPosition } from './position';
import { type TronStepPayload } from './types';
import { getTronSuperRepresentatives } from './utils';
import type { TronKitConnectDep } from '../../../kits/tron/types';
import { luganodesProvider } from '../../../providers/luganodes';
import { p2pProvider } from '../../../providers/p2p';

type TronComposeTransaction = TrezorConnectCoreMethods['tronComposeTransaction'];

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const LUGANODES_HEX = '414ce8225c8ea6c8e1e0a483132211610c765fc6df';
const P2P_HEX = '414e4e68d51df137837ffda057af5efc587e01aac0';
const BANDWIDTH = 282;

const trxSymbol = asNetworkSymbol('trx');

const descriptor = createTronNativeProductDescriptor({
    networkSymbol: trxSymbol,
    messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
});

const superRepresentatives = getTronSuperRepresentatives({
    networkSymbol: trxSymbol,
    providers: [luganodesProvider, p2pProvider],
});

const toAccount = (scenario: TronStakingScenario) =>
    mockTronStakingAccount(scenario, { descriptor: asAccountDescriptor(DESCRIPTOR) });

const getPosition = (params: GetPositionParams) =>
    getTronNativeProductPosition({ ...params, descriptor, superRepresentatives });

const toStep = (payload: TronStepPayload): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation: false,
    review: 'app-and-device',
    payload,
});

const createDeps = () => {
    const composeTransaction = mock<TronComposeTransaction>(() =>
        Promise.resolve(
            ok({
                rawDataHex: '0a02',
                ref_block_bytes: '0000',
                ref_block_hash: '0000000000000000',
                expiration: 1_800_003_600_000,
                timestamp: 1_800_000_000_000,
                bandwidth: BANDWIDTH,
            }),
        ),
    );
    const connect = {
        tronComposeTransaction: composeTransaction,
        tronSignTransaction:
            mockNotExpected<TrezorConnectCoreMethods['tronSignTransaction']>('tronSignTransaction'),
    };

    return {
        ...createMockDeps<TronKitConnectDep>({ getTrezorConnect: () => connect }),
        composeTransaction,
    };
};

type ComposeParams = {
    scenario: TronStakingScenario;
    payload: TronStepPayload;
    plan?: Partial<StakingPlan>;
    stepOptions?: ComposeStepParams['stepOptions'];
};

const compose = (
    { scenario, payload, plan = {}, stepOptions = {} }: ComposeParams,
    deps = createDeps(),
) =>
    composeTronNativeStep(
        {
            getPosition,
            account: toAccount(scenario),
            plan: mockStakingPlan({ productId: descriptor.id, ...plan }),
            step: toStep(payload),
            transactions: [],
            productInfo: null,
            customFee: null,
            feeInfo: mockStakingFeeInfo(),
            stepOptions,
        },
        deps,
    );

const STAKE_AMOUNT = stakingAmountSchema.parse('100000000');
const VOTES = toTronVoteOptions([
    { address: MOCK_TRON_LUGANODES_SR, votes: 600 },
    { address: MOCK_TRON_P2P_ORG_SR, votes: 400 },
]);
const VOTE_CONTRACT = {
    type: 'VoteWitnessContract',
    parameter: {
        value: {
            owner_address: OWNER_HEX,
            votes: [
                { address: LUGANODES_HEX, count: 600 },
                { address: P2P_HEX, count: 400 },
            ],
        },
    },
};

describe('composeTronNativeStep', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(MOCK_STAKING_NOW_SECONDS * 1000);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    it('freezes the amount for the resource, which leaves the balance with the fee', async () => {
        const deps = createDeps();
        const composed = await compose(
            {
                scenario: 'none',
                payload: { kind: 'freeze', amount: STAKE_AMOUNT, resource: 'bandwidth' },
            },
            deps,
        );

        expect(composed.feeLevels.normal).toMatchObject({ fee: '0', totalSpent: STAKE_AMOUNT });
        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount: STAKE_AMOUNT }]);
        expect(composed.unsignedTx).toEqual({
            contract: {
                type: 'FreezeBalanceV2Contract',
                parameter: {
                    value: { owner_address: OWNER_HEX, balance: 100_000_000, resource: 0 },
                },
            },
            bandwidth: BANDWIDTH,
        });
    });

    it('unfreezes the amount of the resource, which leaves the balance nothing but the fee', async () => {
        const composed = await compose({
            scenario: 'votedLuganodes',
            payload: {
                kind: 'unstake',
                amount: stakingAmountSchema.parse('500000000'),
                resource: 'energy',
            },
        });

        expect(composed.feeLevels.normal).toMatchObject({ fee: '0', totalSpent: '0' });
        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount: '500000000' }]);
        expect(composed.unsignedTx).toMatchObject({
            contract: {
                type: 'UnfreezeBalanceV2Contract',
                parameter: { value: { balance: 500_000_000, resource: 1 } },
            },
        });
    });

    it('votes with the allocation the step is given, on the voting power the account has now', async () => {
        const composed = await compose({
            scenario: 'frozenNotVoted',
            payload: { kind: 'vote', votes: null },
            stepOptions: VOTES,
        });

        expect(composed.unsignedTx).toEqual({ contract: VOTE_CONTRACT, bandwidth: BANDWIDTH });
        expect(composed.outputs).toEqual([
            { address: MOCK_TRON_LUGANODES_SR, amount: '0' },
            { address: MOCK_TRON_P2P_ORG_SR, amount: '0' },
        ]);
        expect(composed.feeLevels.normal).toMatchObject({ totalSpent: '0' });
    });

    it('votes with the allocation of the plan, which names its targets', async () => {
        const composed = await compose({
            scenario: 'frozenNotVoted',
            payload: { kind: 'vote', votes: VOTES.votes as never },
        });

        expect(composed.unsignedTx).toEqual({ contract: VOTE_CONTRACT, bandwidth: BANDWIDTH });
    });

    it.each([
        [
            'no allocation anywhere',
            { scenario: 'frozenNotVoted', payload: { kind: 'vote', votes: null } },
            STAKING_PRODUCT_ERROR_CODES.votesRequired,
        ],
        [
            'more votes than the account has now',
            {
                scenario: 'unstakingPending',
                payload: { kind: 'vote', votes: null },
                stepOptions: toTronVoteOptions([{ address: MOCK_TRON_LUGANODES_SR, votes: 501 }]),
            },
            STAKING_PRODUCT_ERROR_CODES.votesAboveVotingPower,
        ],
        [
            'an option the step does not take',
            {
                scenario: 'frozenNotVoted',
                payload: { kind: 'vote', votes: null },
                stepOptions: { ...VOTES, resource: 'energy' },
            },
            STAKING_PRODUCT_ERROR_CODES.unknownOption,
        ],
        [
            'an allocation given to a vote the plan already allocated',
            {
                scenario: 'frozenNotVoted',
                payload: { kind: 'vote', votes: VOTES.votes as never },
                stepOptions: toTronVoteOptions([{ address: MOCK_TRON_LUGANODES_SR, votes: 1 }]),
            },
            STAKING_PRODUCT_ERROR_CODES.unknownOption,
        ],
        [
            'nothing frozen to vote with',
            { scenario: 'none', payload: { kind: 'vote', votes: null }, stepOptions: VOTES },
            STAKING_PRODUCT_ERROR_CODES.operationUnavailable,
        ],
    ] satisfies [string, ComposeParams, string][])(
        'refuses a vote with %s',
        async (_name, params, code) => {
            const deps = createDeps();

            await expect(compose(params, deps)).rejects.toThrow(new StakingAdapterError(code));
            expect(deps.composeTransaction).not.toHaveBeenCalled();
        },
    );

    it('withdraws what has expired by now, which the review shows', async () => {
        const composed = await compose({
            scenario: 'unstakingWithdrawable',
            payload: { kind: 'withdraw' },
        });

        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount: '300000000' }]);
        expect(composed.unsignedTx).toMatchObject({
            contract: { type: 'WithdrawExpireUnfreezeContract' },
        });
    });

    it('refuses a withdrawal once nothing has expired', async () => {
        await expect(
            compose({ scenario: 'unstakingPending', payload: { kind: 'withdraw' } }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw));
    });

    it('claims the reward the account holds now, which the review shows', async () => {
        const composed = await compose({ scenario: 'votedLuganodes', payload: { kind: 'claim' } });

        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount: '1500000' }]);
        expect(composed.unsignedTx).toMatchObject({
            contract: { type: 'WithdrawBalanceContract' },
        });
    });

    it('refuses a claim while the reward is on cooldown', async () => {
        await expect(
            compose({ scenario: 'rewardsOnCooldown', payload: { kind: 'claim' } }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToClaim));
    });
});
