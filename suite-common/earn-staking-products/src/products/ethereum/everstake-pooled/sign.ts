import {
    STAKING_PRODUCT_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingProductErrorCode,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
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

type EverstakePoolDep = GetTrezorBlockchainDep<'getAccountInfo'>;

const fetchEverstakePool = async (
    account: StakingAccount,
    deps: EverstakePoolDep,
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

const staleError = (code: StakingProductErrorCode) =>
    new StakingAdapterError(code, { isAccountStale: true });

type VerifyEverstakePoolStateParams = {
    payload: EthereumEverstakePooledStepPayload;
    account: StakingAccount;
};

// The pool as the backend reports it right before signing: an unstake must still be covered by
// the stake, a withdrawal must have its request filled in full, for the amount the review showed.
// A stake has nothing to check.
export const verifyEverstakePoolState = async (
    { payload, account }: VerifyEverstakePoolStateParams,
    deps: EverstakePoolDep,
): Promise<void> => {
    if (payload.kind === 'stake') return;

    const pool = await fetchEverstakePool(account, deps);

    if (payload.kind === 'unstake') {
        if (new BigNumber(pool.autocompoundBalance).lt(payload.amount)) {
            throw staleError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
        }

        return;
    }

    if (!isPositiveStakingAmount(pool.withdrawTotalAmount)) {
        throw staleError(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
    }

    if (!new BigNumber(pool.claimableAmount).eq(pool.withdrawTotalAmount)) {
        throw staleError(STAKING_PRODUCT_ERROR_CODES.withdrawRequestNotFilled);
    }

    // Another request filled since the plan would claim more than the review showed.
    if (!new BigNumber(pool.claimableAmount).eq(payload.amount)) {
        throw staleError(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged);
    }
};

export type SignEthereumEverstakePooledStepParams = SignStepParams & {
    deployment: EverstakePoolDeployment;
    sdkSource: string;
};

type VerifyEverstakePositionParams = Pick<
    SignEthereumEverstakePooledStepParams,
    'plan' | 'productInfo' | 'getAccount' | 'getTransactions' | 'deployment'
> & {
    payload: EthereumEverstakePooledStepPayload;
};

// The position once the device slot opens, from the account and its transactions as they are
// then: a transaction synced during the backend calls, or while the slot was busy on mobile, moves
// it whether it mined or is pending. The plan must still fit it, by the rules that offer the
// buttons: the operation offered, an unstake within the stake, a withdrawal of the reviewed
// amount. A stake is never refused.
const verifyEverstakePosition = ({
    payload,
    plan,
    productInfo,
    getAccount,
    getTransactions,
    deployment,
}: VerifyEverstakePositionParams): void => {
    if (payload.kind === 'stake') return;

    const position = getEthereumEverstakePooledProductPosition({
        productId: plan.productId,
        poolAddress: deployment.poolAddress,
        withdrawTreasuryAddress: deployment.withdrawTreasuryAddress,
        accountingAddress: deployment.accountingAddress,
        account: getAccount(),
        productInfo,
        transactions: getTransactions(),
    });

    if (!position?.operations.includes(payload.kind)) {
        throw staleError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
    }

    if (payload.kind === 'unstake') {
        if (new BigNumber(payload.amount).gt(position.balances.staked)) {
            throw staleError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
        }

        return;
    }

    if (!new BigNumber(position.balances.withdrawable).eq(payload.amount)) {
        throw staleError(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged);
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

    return await signEvmTransaction(
        {
            ...params,
            verifyWhileResolvingNonce: () =>
                verifyEverstakePoolState({ payload, account: params.account }, deps),
            verifyBeforeDevice: () => verifyEverstakePosition({ ...params, payload }),
        },
        deps,
    );
};
