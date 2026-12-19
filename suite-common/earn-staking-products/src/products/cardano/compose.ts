import {
    type ComposeStepParams,
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingStepOutput,
} from '@suite-common/earn-staking-common';
import {
    getCardanoPoolIdHex,
    getDelegationCertificates,
    getDeregistrationCertificate,
    getStakingPath,
    getVotingCertificates,
} from '@trezor/network-cardano-suite-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { type CardanoStepPayload, parseCardanoStepPayload } from './types';
import { getCardanoVoteDrep, getParsedCardanoStakingInfo } from './utils';
import { composeCardanoTransaction } from '../../kits/cardano/compose';
import {
    type CardanoKitDeps,
    type CardanoStakingRequest,
    type CardanoUnsignedTx,
    type CardanoWithdrawal,
    cardanoStakingRequestSchema,
    parseCardanoUnsignedTx,
} from '../../kits/cardano/types';
import {
    ZERO_STAKING_AMOUNT,
    isPositiveStakingAmount,
    toStakingAmount,
} from '../../utils/stakingAmounts';

const getRewardWithdrawal = (account: StakingAccount, stakingPath: string): CardanoWithdrawal => {
    const stakingInfo = getParsedCardanoStakingInfo({ account });

    if (stakingInfo === null) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
    }

    const { rewards, stakeAddress } = stakingInfo;

    if (stakeAddress === null || !isPositiveStakingAmount(rewards)) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
    }

    return { amount: rewards, path: stakingPath, stakeAddress };
};

const hasRewards = (account: StakingAccount): boolean => {
    const stakingInfo = getParsedCardanoStakingInfo({ account });

    return stakingInfo !== null && isPositiveStakingAmount(stakingInfo.rewards);
};

type GetCardanoStakingRequestParams = {
    account: StakingAccount;
    payload: CardanoStepPayload;
};

export const getCardanoStakingRequest = ({
    account,
    payload,
}: GetCardanoStakingRequestParams): CardanoStakingRequest => {
    const stakingPath = getStakingPath(account);

    switch (payload.kind) {
        case 'delegate': {
            const voteDrep = payload.drepId === null ? null : getCardanoVoteDrep(payload.drepId);

            if (payload.drepId !== null && voteDrep === null) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidDrep);
            }

            return cardanoStakingRequestSchema.parse({
                certificates: [
                    ...getDelegationCertificates(
                        stakingPath,
                        getCardanoPoolIdHex(payload.poolId),
                        payload.register,
                    ),
                    ...(voteDrep === null ? [] : getVotingCertificates(stakingPath, voteDrep)),
                ],
                withdrawals: [],
            });
        }
        case 'deregister':
            return cardanoStakingRequestSchema.parse({
                certificates: [getDeregistrationCertificate(stakingPath)],
                withdrawals: hasRewards(account) ? [getRewardWithdrawal(account, stakingPath)] : [],
            });
        case 'claim':
            return { certificates: [], withdrawals: [getRewardWithdrawal(account, stakingPath)] };
        case 'vote': {
            const voteDrep = getCardanoVoteDrep(payload.drepId);

            if (voteDrep === null) {
                throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidDrep);
            }

            const certificates = getVotingCertificates(stakingPath, voteDrep);

            return cardanoStakingRequestSchema.parse({ certificates, withdrawals: [] });
        }
        default:
            return exhaustive(payload);
    }
};

type GetCardanoOutputAmountParams = {
    account: StakingAccount;
    payload: CardanoStepPayload;
    plan: CardanoUnsignedTx['plan'];
};

const getCardanoOutputAmount = ({
    account,
    payload,
    plan,
}: GetCardanoOutputAmountParams): StakingAmount => {
    switch (payload.kind) {
        case 'delegate':
        case 'deregister':
            return toStakingAmount(
                BigNumber.max(new BigNumber(account.availableBalance).minus(plan.totalSpent), 0),
            );
        case 'claim':
            return getRewardWithdrawal(account, getStakingPath(account)).amount;
        case 'vote':
            return ZERO_STAKING_AMOUNT;
        default:
            return exhaustive(payload);
    }
};

export const composeCardanoStep = async (
    { account, step }: ComposeStepParams,
    deps: CardanoKitDeps,
): Promise<ComposedStakingStep> => {
    const payload = parseCardanoStepPayload(step);
    const request = getCardanoStakingRequest({ account, payload });

    const toOutput = (amount: StakingAmount): StakingStepOutput => ({
        address: account.descriptor,
        amount,
    });

    const composed = await composeCardanoTransaction(
        { account, request, outputs: [toOutput(ZERO_STAKING_AMOUNT)] },
        deps,
    );

    if (composed.unsignedTx === null) {
        return composed;
    }

    const { plan } = parseCardanoUnsignedTx(composed.unsignedTx);

    return { ...composed, outputs: [toOutput(getCardanoOutputAmount({ account, payload, plan }))] };
};
