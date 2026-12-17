import {
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingPosition,
    type StakingProductAdapter,
    type StakingProductLimits,
} from '@suite-common/earn-staking-common';

import { type TronStepPayload, parseTronStepPayload } from './types';
import { checkTronStep } from './utils';
import { signTronContract } from '../../../kits/tron/sign';
import {
    type TronKitDeps,
    type TronUnsignedTx,
    parseTronUnsignedTx,
} from '../../../kits/tron/types';

type GetStepValidationErrorCodeParams = {
    payload: TronStepPayload;
    unsignedTx: TronUnsignedTx;
    composedAmount: StakingAmount | undefined;
    composedFee: StakingAmount | undefined;
    account: StakingAccount;
    position: StakingPosition | null;
    limits: StakingProductLimits;
};

// Why the account as it stands no longer backs the composed step, or null: what the plan checked,
// on the position of this moment, with the votes the composed contract gives and the amount the
// review showed for a withdrawal.
const getStepValidationErrorCode = ({
    payload,
    unsignedTx,
    composedAmount,
    composedFee,
    account,
    position,
    limits,
}: GetStepValidationErrorCodeParams): string | null => {
    const { contract } = unsignedTx;

    if (payload.kind === 'vote' && contract.type !== 'VoteWitnessContract') {
        return STAKING_PRODUCT_ERROR_CODES.composedStepStale;
    }

    const votes =
        contract.type === 'VoteWitnessContract'
            ? contract.parameter.value.votes.reduce((sum, { count }) => sum + count, 0)
            : undefined;

    const checked = checkTronStep({
        payload,
        account,
        position,
        limits,
        votes,
        composedAmount,
        composedFee,
    });

    return checked.kind === 'refused' ? checked.code : null;
};

export type SignTronNativeStepParams = SignStepParams & {
    getPosition: StakingProductAdapter['getPosition'];
    limits: StakingProductLimits;
};

export const signTronNativeStep = async (
    {
        getPosition,
        limits,
        account,
        step,
        transactions,
        productInfo,
        composedStep,
        feeLevel,
        getAccount,
        getTransactions,
        runOnDevice,
    }: SignTronNativeStepParams,
    deps: TronKitDeps,
): Promise<SignedStakingStep> => {
    const payload = parseTronStepPayload(step);
    const unsignedTx = parseTronUnsignedTx(composedStep.unsignedTx);
    const composedAmount = composedStep.outputs[0]?.amount;
    const level = composedStep.feeLevels[feeLevel];
    const composedFee = level?.type === 'final' ? level.fee : undefined;

    const verify = (
        currentAccount: SignStepParams['account'],
        currentTransactions: SignStepParams['transactions'],
    ): void => {
        const errorCode = getStepValidationErrorCode({
            payload,
            unsignedTx,
            composedAmount,
            composedFee,
            account: currentAccount,
            limits,
            position: getPosition({
                account: currentAccount,
                productInfo,
                transactions: currentTransactions,
            }),
        });

        if (errorCode !== null) {
            throw new StakingAdapterError(errorCode, { isAccountStale: true });
        }
    };

    // Checked before the backend calls, on the state the signing started from, and again once the
    // device slot opens, on the account as it is then: a batch unlocks by the clock meanwhile.
    verify(account, transactions);

    return await signTronContract(
        {
            account,
            composedStep,
            feeLevel,
            getAccount,
            runOnDevice,
            verifyBeforeDevice: () => verify(getAccount(), getTransactions()),
        },
        deps,
    );
};
