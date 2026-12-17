import {
    type ComposeStepParams,
    type GetPositionParams,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingPlan,
    type StakingStep,
    stakingAmountSchema,
    toTronVoteOptions,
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
    account?: ComposeStepParams['account'];
};

const compose = (
    {
        scenario,
        payload,
        plan = {},
        stepOptions = {},
        account = toAccount(scenario),
    }: ComposeParams,
    deps = createDeps(),
) =>
    composeTronNativeStep(
        {
            getPosition,
            limits: descriptor.limits,
            account,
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

    // 5 TRX and no free bandwidth: the freeze itself burns the bandwidth fee.
    const lowBalanceWithoutBandwidth = (() => {
        const account = toAccount('none');
        const { tronResources } = account.misc;

        if (tronResources === undefined) {
            throw new Error('Expected the none fixture to carry resources');
        }

        return {
            ...account,
            balance: '5000000',
            availableBalance: '5000000',
            misc: { tronResources: { ...tronResources, availableFreeBandwidth: 0 } },
        };
    })();

    const freezeOf = (amount: string): TronStepPayload => ({
        kind: 'freeze',
        amount: stakingAmountSchema.parse(amount),
        resource: 'energy',
    });

    it('composes a freeze whose fee, once priced, eats into the reserve to the fee and the most the balance freezes', async () => {
        const deps = createDeps();

        // 4.5 TRX passes the plan's check; with the 0.282 TRX fee only 0.218 TRX would be left.
        const composed = await compose(
            {
                scenario: 'none',
                payload: freezeOf('4500000'),
                account: lowBalanceWithoutBandwidth,
            },
            deps,
        );

        expect(composed).toEqual({
            feeLevels: {
                normal: {
                    type: 'error',
                    error: STAKING_PRODUCT_ERROR_CODES.amountAboveMaximum,
                    errorMessage: {
                        id: 'TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING',
                        values: { amount: '0.5', networkDisplaySymbol: 'TRX' },
                    },
                    fee: '282000',
                    max: '4218000',
                },
            },
            outputs: [{ address: DESCRIPTOR, amount: '4500000' }],
            unsignedTx: null,
            validityMs: null,
        });
        expect(deps.composeTransaction).toHaveBeenCalledTimes(1);
    });

    // 1.6 TRX and no free bandwidth: after the fee and the reserve less than the 1 TRX minimum is left.
    const tinyBalanceWithoutBandwidth = {
        ...lowBalanceWithoutBandwidth,
        balance: '1600000',
        availableBalance: '1600000',
    };

    it.each([
        [
            'the reserve, once the fee is priced',
            '1100000',
            STAKING_PRODUCT_ERROR_CODES.amountAboveMaximum,
        ],
        ['the balance', '2000000', 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE'],
    ])(
        'keeps the fee but no maximum below the minimum stake on a freeze above %s',
        async (_name, amount, error) => {
            const composed = await compose({
                scenario: 'none',
                payload: freezeOf(amount),
                account: tinyBalanceWithoutBandwidth,
            });

            expect(composed.feeLevels.normal).toMatchObject({
                type: 'error',
                error,
                fee: '282000',
            });
            expect(composed.feeLevels.normal).not.toHaveProperty('max');
        },
    );

    it('adds the most the balance freezes to the level of a freeze the balance cannot pay', async () => {
        const composed = await compose({
            scenario: 'none',
            payload: freezeOf('10000000'),
            account: lowBalanceWithoutBandwidth,
        });

        expect(composed.feeLevels.normal).toEqual({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            errorMessage: {
                id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                values: { networkDisplaySymbol: 'TRX' },
            },
            fee: '282000',
            max: '4218000',
        });
        expect(composed.unsignedTx).toBeNull();
    });

    it('freezes an amount whose fee still leaves the reserve', async () => {
        const composed = await compose({
            scenario: 'none',
            payload: freezeOf('4200000'),
            account: lowBalanceWithoutBandwidth,
        });

        expect(composed.feeLevels.normal).toMatchObject({ fee: '282000', totalSpent: '4482000' });
    });

    it.each([
        [
            'more than is frozen for the resource now',
            { amount: '1000000001', scenario: 'votedLuganodes', resource: 'energy' },
            STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked,
        ],
        [
            'a resource nothing is frozen for',
            { amount: '1', scenario: 'frozenNotVoted', resource: 'bandwidth' },
            STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked,
        ],
        [
            'the most unstakes still unlocking',
            { amount: '1000000', scenario: 'unstakingAtLimit', resource: 'energy' },
            STAKING_PRODUCT_ERROR_CODES.unstakeLimitReached,
        ],
    ] satisfies [
        string,
        { amount: string; scenario: TronStakingScenario; resource: 'energy' | 'bandwidth' },
        string,
    ][])(
        'refuses an unstake of %s, which the refreshed account no longer backs',
        async (_name, { amount, scenario, resource }, code) => {
            const deps = createDeps();

            await expect(
                compose(
                    {
                        scenario,
                        payload: {
                            kind: 'unstake',
                            amount: stakingAmountSchema.parse(amount),
                            resource,
                        },
                    },
                    deps,
                ),
            ).rejects.toThrow(new StakingAdapterError(code));
            expect(deps.composeTransaction).not.toHaveBeenCalled();
        },
    );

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
