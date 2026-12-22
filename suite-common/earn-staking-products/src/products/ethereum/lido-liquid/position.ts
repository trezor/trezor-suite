import {
    type GetPositionParams,
    type StakingAccount,
    type StakingAmount,
    type StakingOperation,
    type StakingPosition,
    type StakingProductId,
} from '@suite-common/earn-staking-common';
import {
    LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    type LidoDeployment,
    WSTETH_DECIMALS,
} from '@trezor/network-ethereum-suite-common';
import { BigNumber } from '@trezor/utils';

import { getEthereumLidoLiquidProductTransactions } from './transactions';
import { lidoProvider } from '../../../providers/lido';
import { getStakingPositionStatus } from '../../../utils/getStakingPositionStatus';
import { isStakingOperationPending } from '../../../utils/isStakingOperationPending';
import {
    ZERO_STAKING_AMOUNT,
    isPositiveStakingAmount,
    toStakingAmount,
} from '../../../utils/stakingAmounts';

// The app account carries a token balance in whole tokens, not in the token's smallest unit.
export const getWstETHBalance = (
    account: StakingAccount,
    deployment: LidoDeployment,
): StakingAmount => {
    const token = account.tokens?.find(
        ({ contract }) => contract.toLowerCase() === deployment.wstETH,
    );

    if (token?.balance === undefined) {
        return ZERO_STAKING_AMOUNT;
    }

    return toStakingAmount(new BigNumber(token.balance).shiftedBy(token.decimals));
};

export type GetEthereumLidoLiquidProductPositionParams = GetPositionParams & {
    productId: StakingProductId;
    deployment: LidoDeployment;
};

export const getEthereumLidoLiquidProductPosition = ({
    productId,
    deployment,
    account,
    productInfo,
    transactions,
    accountData,
}: GetEthereumLidoLiquidProductPositionParams): StakingPosition | null => {
    const tokenBalance = getWstETHBalance(account, deployment);
    const { pendingTransactions } = getEthereumLidoLiquidProductTransactions({
        transactions,
        deployment,
    });
    const isStakePending = isStakingOperationPending({ operation: 'stake', pendingTransactions });

    const hasTokens = isPositiveStakingAmount(tokenBalance);

    const unstaking = accountData?.unstaking ?? ZERO_STAKING_AMOUNT;
    const withdrawable = accountData?.withdrawable ?? ZERO_STAKING_AMOUNT;
    const amountOutsideBalance = toStakingAmount(BigNumber.sum(unstaking, withdrawable));

    if (!hasTokens && !isStakePending && !isPositiveStakingAmount(amountOutsideBalance)) {
        return null;
    }

    // Position value uses the current wstETH rate. Withdrawal value comes from the queue.
    const liquidTokenValue = productInfo?.liquidTokenValue ?? 0;

    const staked = toStakingAmount(
        new BigNumber(tokenBalance)
            .times(liquidTokenValue)
            .shiftedBy(-WSTETH_DECIMALS)
            .integerValue(BigNumber.ROUND_DOWN),
    );

    const balances = {
        staked,
        pending: ZERO_STAKING_AMOUNT,
        unstaking,
        withdrawable,
        rewards: ZERO_STAKING_AMOUNT,
    };

    // The wstETH held is staked whatever it is worth, so it is active even while its value, and
    // with it the staked balance, is not read.
    const status = hasTokens ? 'active' : getStakingPositionStatus({ balances, isStakePending });
    const operations: StakingOperation[] = ['stake'];

    if (hasTokens && pendingTransactions.length === 0) {
        operations.push('unstake');
    }

    if (isPositiveStakingAmount(withdrawable) && pendingTransactions.length === 0) {
        operations.push('withdraw');
    }

    return {
        productId,
        status,
        lockup: 'liquid',
        balances,
        amountOutsideBalance,
        activations: [],
        unlocks: [],
        targets: hasTokens
            ? [
                  {
                      address: deployment.wstETH,
                      providerId: lidoProvider.id,
                      name: lidoProvider.name,
                      amount: staked,
                  },
              ]
            : [],
        operations,
        pendingTransactions,
        warnings: [],
        details: { kind: 'liquid-token', contract: deployment.wstETH, balance: tokenBalance },
        // The queue can finalize a withdrawal without a new account transaction.
        revalidateAt: isPositiveStakingAmount(unstaking)
            ? Date.now() + LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS
            : null,
    };
};
