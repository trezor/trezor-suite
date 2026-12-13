import {
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { BigNumber } from '@trezor/utils';

import { verifyEverstakeCalldata } from './calldata';
import { type EverstakePoolDeployment } from './deployments';
import {
    ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES,
    type EthereumEverstakePooledStepPayload,
    type EverstakePool,
    parseEthereumEverstakePooledStepPayload,
} from './types';
import { findEverstakePoolByAccount } from './utils';
import { signEvmTransaction } from '../../../kits/evm/sign';
import { type EvmKitDeps, parseEvmUnsignedTx } from '../../../kits/evm/types';
import { isPositiveStakingAmount } from '../../../utils/stakingAmounts';

const fetchEverstakePool = async (
    account: StakingAccount,
    deps: EvmKitDeps,
): Promise<EverstakePool> => {
    const info = await deps.getTrezorBlockchain().getAccountInfo({
        coin: asCoinSymbol(account.symbol),
        identity: account.deviceState,
        details: 'tokenBalances',
        descriptor: account.descriptor,
    });

    const pool = info.success
        ? findEverstakePoolByAccount({ ...account, misc: info.payload.misc })
        : undefined;

    if (pool === undefined) {
        throw new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.poolStateUnavailable);
    }

    return pool;
};

type VerifyEverstakePoolStateParams = {
    payload: EthereumEverstakePooledStepPayload;
    account: StakingAccount;
};

// The pool as it stands right before signing: an unstake must still be covered by the stake,
// a withdrawal must have its request filled in full, for the amount the review showed. A stake has
// nothing to check.
export const verifyEverstakePoolState = async (
    { payload, account }: VerifyEverstakePoolStateParams,
    deps: EvmKitDeps,
): Promise<void> => {
    if (payload.kind === 'stake') return;

    const pool = await fetchEverstakePool(account, deps);

    if (payload.kind === 'unstake') {
        if (new BigNumber(pool.autocompoundBalance).lt(payload.amount)) {
            throw new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.unstakeAboveStaked);
        }

        return;
    }

    if (!isPositiveStakingAmount(pool.withdrawTotalAmount)) {
        throw new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.nothingToWithdraw);
    }

    if (!new BigNumber(pool.claimableAmount).eq(pool.withdrawTotalAmount)) {
        throw new StakingAdapterError(
            ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.withdrawRequestNotFilled,
        );
    }

    // Another request filled since the plan would claim more than the review showed.
    if (!new BigNumber(pool.claimableAmount).eq(payload.amount)) {
        throw new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.withdrawAmountChanged);
    }
};

export type SignEthereumEverstakePooledStepParams = SignStepParams & {
    deployment: EverstakePoolDeployment;
    sdkSource: string;
};

export const signEthereumEverstakePooledStep = async (
    params: SignEthereumEverstakePooledStepParams,
    deps: EvmKitDeps,
): Promise<SignedStakingStep> => {
    const payload = parseEthereumEverstakePooledStepPayload(params.step);
    const unsignedTx = parseEvmUnsignedTx(params.composedStep.unsignedTx);

    verifyEverstakeCalldata({
        payload,
        call: unsignedTx,
        deployment: params.deployment,
        sdkSource: params.sdkSource,
    });

    await verifyEverstakePoolState({ payload, account: params.account }, deps);

    return signEvmTransaction(params, deps);
};
