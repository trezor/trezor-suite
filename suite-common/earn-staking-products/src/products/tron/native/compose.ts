import {
    type ComposeStepParams,
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingFeeLevel,
    type StakingPosition,
    type StakingProductAdapter,
    type StakingProductLimits,
    type StakingStepOutput,
    TRON_VOTES_OPTION_KEY,
    type TronVoteAllocation,
} from '@suite-common/earn-staking-common';
import { tronAddressToHex } from '@trezor/network-tron/utils';
import {
    type TronStakingContract,
    buildFreezeBalanceV2Contract,
    buildUnfreezeBalanceV2Contract,
    buildVoteWitnessContract,
    buildWithdrawBalanceContract,
    buildWithdrawExpireUnfreezeContract,
} from '@trezor/network-tron-suite-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { TRON_STAKE_RESERVE } from './constants';
import { getTronVoteTotal, hasUnknownTronOptions, parseTronVoteAllocation } from './options';
import { type TronStepPayload, parseTronStepPayload } from './types';
import { type TronStepCheck, checkTronStep, getTronMaxStakeAmount } from './utils';
import { composeTronContract, getTronNetworkConfig } from '../../../kits/tron/compose';
import type { TronKitConnectDep } from '../../../kits/tron/types';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

const getTronOwnerHex = (account: StakingAccount): string => {
    const ownerHex = tronAddressToHex(account.descriptor);

    if (ownerHex === null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidAddress);
    }

    return ownerHex;
};

const buildTronVoteContract = (
    account: StakingAccount,
    allocation: readonly TronVoteAllocation[],
): TronStakingContract =>
    buildVoteWitnessContract({
        ownerHex: getTronOwnerHex(account),
        votes: allocation.map(({ address, votes }) => {
            const addressHex = tronAddressToHex(address);

            if (addressHex === null) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidAddress);
            }

            return { addressHex, count: votes };
        }),
    });

type ComposeInputs = {
    contract: TronStakingContract;
    outputs: readonly StakingStepOutput[];
    spentFromBalance: StakingAmount;
};

type GetComposeInputsParams = {
    account: StakingAccount;
    position: StakingPosition | null;
    limits: StakingProductLimits;
    payload: TronStepPayload;
    stepOptions: ComposeStepParams['stepOptions'];
};

const getAcceptedAmount = (checked: TronStepCheck): StakingAmount => {
    if (checked.kind === 'refused') {
        throw new StakingAdapterError(checked.code);
    }

    return checked.amount;
};

const getComposeInputs = ({
    account,
    position,
    limits,
    payload,
    stepOptions,
}: GetComposeInputsParams): ComposeInputs => {
    const check = (votes?: number) =>
        getAcceptedAmount(checkTronStep({ payload, account, position, limits, votes }));

    const toAccountOutput = (amount: StakingAmount): StakingStepOutput[] => [
        { address: account.descriptor, amount },
    ];

    switch (payload.kind) {
        case 'freeze':
            return {
                contract: buildFreezeBalanceV2Contract({
                    ownerHex: getTronOwnerHex(account),
                    balance: Number(payload.amount),
                    resourceType: payload.resource,
                }),
                outputs: toAccountOutput(payload.amount),
                spentFromBalance: payload.amount,
            };
        case 'unstake':
            return {
                contract: buildUnfreezeBalanceV2Contract({
                    ownerHex: getTronOwnerHex(account),
                    balance: Number(payload.amount),
                    resourceType: payload.resource,
                }),
                outputs: toAccountOutput(check()),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        case 'vote': {
            // The stake plan's vote takes the allocation the form holds once the freeze confirmed;
            // a vote on its own carries it in the plan, whose targets name it, and takes none here.
            const stepOptionKeys = payload.votes === null ? [TRON_VOTES_OPTION_KEY] : [];

            if (hasUnknownTronOptions(stepOptions, stepOptionKeys)) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unknownOption);
            }

            const allocation = parseTronVoteAllocation(
                payload.votes ?? stepOptions[TRON_VOTES_OPTION_KEY],
            );

            check(getTronVoteTotal(allocation));

            return {
                contract: buildTronVoteContract(account, allocation),
                outputs: allocation.map(({ address }) => ({
                    address,
                    amount: ZERO_STAKING_AMOUNT,
                })),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        }
        case 'withdraw':
            return {
                contract: buildWithdrawExpireUnfreezeContract({
                    ownerHex: getTronOwnerHex(account),
                }),
                outputs: toAccountOutput(check()),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        case 'claim':
            return {
                contract: buildWithdrawBalanceContract({ ownerHex: getTronOwnerHex(account) }),
                outputs: toAccountOutput(check()),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        default:
            return exhaustive(payload);
    }
};

type CheckFreezeLevelParams = Omit<GetComposeInputsParams, 'stepOptions'> & {
    level: StakingFeeLevel;
};

// The freeze's fee is known only once the kit priced it: a level that leaves less than the reserve
// with it composes to an error carrying the fee and the most the balance freezes at it, for the
// form's Max to compose again, instead of the plan's refusal alone. The sign refuses the amount.
// A maximum below the minimum stake is none the form can use, so the level carries the fee alone.
const checkFreezeLevel = ({
    level,
    account,
    position,
    limits,
    payload,
}: CheckFreezeLevelParams): StakingFeeLevel => {
    if (level.fee === undefined) {
        return level;
    }

    const max = getTronMaxStakeAmount({
        availableBalance: account.availableBalance,
        limits,
        fee: level.fee,
    });
    const withMax = new BigNumber(max).lt(limits.minStakeAmount) ? {} : { max };

    if (level.type === 'error') {
        return { ...level, ...withMax };
    }

    const checked = checkTronStep({ payload, account, position, limits, composedFee: level.fee });

    if (checked.kind === 'accepted') {
        return level;
    }

    const { displaySymbol, decimals } = getTronNetworkConfig(account.symbol);

    return {
        type: 'error',
        error: checked.code,
        errorMessage: {
            id: 'TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING',
            values: {
                amount: new BigNumber(TRON_STAKE_RESERVE).shiftedBy(-decimals).toFixed(),
                networkDisplaySymbol: displaySymbol,
            },
        },
        fee: level.fee,
        ...withMax,
    };
};

export type ComposeTronNativeStepParams = ComposeStepParams & {
    getPosition: StakingProductAdapter['getPosition'];
    limits: StakingProductLimits;
};

export const composeTronNativeStep = async (
    {
        getPosition,
        limits,
        account,
        step,
        transactions,
        productInfo,
        stepOptions,
    }: ComposeTronNativeStepParams,
    deps: TronKitConnectDep,
): Promise<ComposedStakingStep> => {
    const payload = parseTronStepPayload(step);
    const position = getPosition({ account, productInfo, transactions });
    const inputs = getComposeInputs({ account, position, limits, payload, stepOptions });

    const composed = await composeTronContract({ account, ...inputs }, deps);
    const level = composed.feeLevels.normal;

    if (payload.kind !== 'freeze' || level === undefined) {
        return composed;
    }

    const checked = checkFreezeLevel({ level, account, position, limits, payload });

    if (checked.type === 'final') {
        return composed;
    }

    return {
        feeLevels: { normal: checked },
        outputs: composed.outputs,
        unsignedTx: null,
        validityMs: null,
    };
};
