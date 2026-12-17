import {
    type ComposeStepParams,
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingPosition,
    type StakingProductAdapter,
    type StakingStepOutput,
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

import { TRON_VOTES_OPTION_KEY } from './constants';
import { type TronVoteAllocation, hasUnknownTronOptions, parseTronVoteAllocation } from './options';
import { type TronStepPayload, parseTronStepPayload } from './types';
import { getTronClaimableReward, getTronVotingPower, getTronWithdrawableAmount } from './utils';
import { composeTronContract } from '../../../kits/tron/compose';
import type { TronKitConnectDep } from '../../../kits/tron/types';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';

export const getTronOwnerHex = (account: StakingAccount): string => {
    const ownerHex = tronAddressToHex(account.descriptor);

    if (ownerHex === null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidAddress);
    }

    return ownerHex;
};

export const buildTronVoteContract = (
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
    payload: TronStepPayload;
    stepOptions: ComposeStepParams['stepOptions'];
};

const getComposeInputs = ({
    account,
    position,
    payload,
    stepOptions,
}: GetComposeInputsParams): ComposeInputs => {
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
                outputs: toAccountOutput(payload.amount),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        case 'vote': {
            // The stake plan's vote takes the allocation the form holds once the freeze confirmed;
            // a vote on its own carries it in the plan, whose targets name it, and takes none here.
            const stepOptionKeys = payload.votes === null ? [TRON_VOTES_OPTION_KEY] : [];

            if (hasUnknownTronOptions(stepOptions, stepOptionKeys)) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unknownOption);
            }

            if (account.symbol !== 'trx') {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork);
            }

            const votingPower = getTronVotingPower(position);

            if (votingPower === null) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
            }

            const allocation = parseTronVoteAllocation({
                value: payload.votes ?? stepOptions[TRON_VOTES_OPTION_KEY],
                votingPower,
            });

            return {
                contract: buildTronVoteContract(account, allocation),
                outputs: allocation.map(({ address }) => ({
                    address,
                    amount: ZERO_STAKING_AMOUNT,
                })),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        }
        case 'withdraw': {
            const withdrawable = getTronWithdrawableAmount(position);

            if (withdrawable === null) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
            }

            return {
                contract: buildWithdrawExpireUnfreezeContract({
                    ownerHex: getTronOwnerHex(account),
                }),
                outputs: toAccountOutput(withdrawable),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        }
        case 'claim': {
            const rewards = getTronClaimableReward(position);

            if (rewards === null) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
            }

            return {
                contract: buildWithdrawBalanceContract({ ownerHex: getTronOwnerHex(account) }),
                outputs: toAccountOutput(rewards),
                spentFromBalance: ZERO_STAKING_AMOUNT,
            };
        }
        default:
            return exhaustive(payload);
    }
};

export type ComposeTronNativeStepParams = ComposeStepParams & {
    getPosition: StakingProductAdapter['getPosition'];
};

export const composeTronNativeStep = async (
    {
        getPosition,
        account,
        step,
        transactions,
        productInfo,
        stepOptions,
    }: ComposeTronNativeStepParams,
    deps: TronKitConnectDep,
): Promise<ComposedStakingStep> => {
    const inputs = getComposeInputs({
        account,
        position: getPosition({ account, productInfo, transactions }),
        payload: parseTronStepPayload(step),
        stepOptions,
    });

    return await composeTronContract({ account, ...inputs }, deps);
};
