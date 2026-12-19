import {
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
} from '@suite-common/earn-staking-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { BigNumber } from '@trezor/utils';

import { verifyEverstakeCalldata } from './calldata';
import { type EverstakePoolDeployment } from './deployments';
import { getEthereumEverstakePooledProductPosition } from './position';
import {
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
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.poolStateUnavailable);
    }

    return pool;
};

type VerifyEverstakePoolStateParams = {
    payload: EthereumEverstakePooledStepPayload;
    account: StakingAccount;
};

// The pool as it stands right before signing: an unstake must still be covered by the stake,
// a withdrawal must have its request filled in full, for the amount the review showed. A stake has
// nothing to check. A pool that moved since the plan means the account position is stale.
const refuseStalePool = (code: string): never => {
    throw new StakingAdapterError(code, { isAccountStale: true });
};

export const verifyEverstakePoolState = async (
    { payload, account }: VerifyEverstakePoolStateParams,
    deps: EvmKitDeps,
): Promise<void> => {
    if (payload.kind === 'stake') return;

    const pool = await fetchEverstakePool(account, deps);

    if (payload.kind === 'unstake') {
        if (new BigNumber(pool.autocompoundBalance).lt(payload.amount)) {
            refuseStalePool(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
        }

        return;
    }

    if (!isPositiveStakingAmount(pool.withdrawTotalAmount)) {
        refuseStalePool(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
    }

    if (!new BigNumber(pool.claimableAmount).eq(pool.withdrawTotalAmount)) {
        refuseStalePool(STAKING_PRODUCT_ERROR_CODES.withdrawRequestNotFilled);
    }

    // Another request filled since the plan would claim more than the review showed.
    if (!new BigNumber(pool.claimableAmount).eq(payload.amount)) {
        refuseStalePool(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged);
    }
};

export type SignEthereumEverstakePooledStepParams = SignStepParams & {
    deployment: EverstakePoolDeployment;
    sdkSource: string;
};

type VerifyEverstakeOperationAvailableParams = Pick<
    SignEthereumEverstakePooledStepParams,
    'account' | 'plan' | 'productInfo' | 'getTransactions' | 'deployment'
> & {
    payload: EthereumEverstakePooledStepPayload;
};

const verifyEverstakeOperationAvailable = ({
    payload,
    account,
    plan,
    productInfo,
    getTransactions,
    deployment,
}: VerifyEverstakeOperationAvailableParams): void => {
    if (payload.kind === 'stake') return;

    const position = getEthereumEverstakePooledProductPosition({
        productId: plan.productId,
        poolAddress: deployment.poolAddress,
        withdrawTreasuryAddress: deployment.withdrawTreasuryAddress,
        account,
        productInfo,
        transactions: getTransactions(),
    });

    if (!position?.operations.includes(payload.kind)) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
    }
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

    return signEvmTransaction(
        {
            ...params,
            verifyBeforeDevice: () => verifyEverstakeOperationAvailable({ ...params, payload }),
        },
        deps,
    );
};
