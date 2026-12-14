import {
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    isStakingAdapterError,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';
import { deepEqual } from '@trezor/utils';

import { getCardanoStakingRequest } from './compose';
import { type CardanoStepPayload, parseCardanoStepPayload } from './types';
import {
    getParsedCardanoStakingInfo,
    isCardanoStakeKeyRegistered,
    isCardanoWithdrawalBlocked,
} from './utils';
import { signCardanoTransaction } from '../../kits/cardano/sign';
import {
    type CardanoKitDeps,
    type CardanoStakingRequest,
    cardanoStakingRequestSchema,
    parseCardanoUnsignedTx,
} from '../../kits/cardano/types';

type IsCardanoStepCurrentParams = {
    account: StakingAccount;
    payload: CardanoStepPayload;
};

// What the step's certificates assume of the stake key, which the certificates themselves
// do not show: whether it is registered, keeps a vote and may withdraw its rewards.
const isCardanoStakeKeyAsPlanned = ({ account, payload }: IsCardanoStepCurrentParams): boolean => {
    const stakingInfo = getParsedCardanoStakingInfo({ account });

    switch (payload.kind) {
        case 'delegate':
            return (
                payload.register !== isCardanoStakeKeyRegistered(account) &&
                (payload.drepId !== null || stakingInfo?.drep != null)
            );
        case 'deregister':
        case 'claim':
            return stakingInfo !== null && !isCardanoWithdrawalBlocked(stakingInfo);
        case 'vote':
            return stakingInfo !== null;
        default:
            return exhaustive(payload);
    }
};

const isCardanoRequestCurrent = ({
    account,
    payload,
    composedRequest,
}: IsCardanoStepCurrentParams & { composedRequest: CardanoStakingRequest }): boolean => {
    try {
        const rebuilt = cardanoStakingRequestSchema.parse(
            getCardanoStakingRequest({ account, payload }),
        );

        return deepEqual(rebuilt, composedRequest);
    } catch (error) {
        if (isStakingAdapterError(error)) {
            return false;
        }

        throw error;
    }
};

export type AssertCardanoStepCurrentParams = Pick<
    SignStepParams,
    'account' | 'step' | 'composedStep'
>;

// Checked before the device and again before the push: a signed transaction the account no
// longer allows would be refused by the network, so the step composes again instead.
export const assertCardanoStepCurrent = ({
    account,
    step,
    composedStep,
}: AssertCardanoStepCurrentParams): void => {
    const payload = parseCardanoStepPayload(step);
    const { request } = parseCardanoUnsignedTx(composedStep.unsignedTx);

    if (
        !isCardanoStakeKeyAsPlanned({ account, payload }) ||
        !isCardanoRequestCurrent({ account, payload, composedRequest: request })
    ) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composedStepStale, {
            isAccountStale: true,
        });
    }
};

export const signCardanoStep = async (
    { account, step, composedStep, runOnDevice }: SignStepParams,
    deps: CardanoKitDeps,
): Promise<SignedStakingStep> => {
    assertCardanoStepCurrent({ account, step, composedStep });

    return await signCardanoTransaction({ account, composedStep, runOnDevice }, deps);
};
