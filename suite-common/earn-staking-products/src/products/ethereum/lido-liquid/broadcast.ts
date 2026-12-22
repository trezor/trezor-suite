import type {
    BroadcastStepParams,
    StakingBroadcastResult,
} from '@suite-common/earn-staking-common';
import type { LidoDeployment } from '@trezor/network-ethereum-suite-common';

import { broadcastEvmTransaction } from '../../../kits/evm/broadcast';
import type { EvmKitBlockchainDep } from '../../../kits/evm/types';

type BroadcastLidoStepParams = BroadcastStepParams & { deployment: LidoDeployment };

export const broadcastLidoStep = async (
    params: BroadcastLidoStepParams,
    deps: EvmKitBlockchainDep,
): Promise<StakingBroadcastResult> => {
    const result = await broadcastEvmTransaction(params, deps);
    const { account, deployment, plan, step } = params;

    // The EVM kit records the ETH value. Only a withdrawal request also moves wstETH.
    if (!result.pendingTransaction || step.kind !== 'unstake' || plan.amount === null) {
        return result;
    }

    const token = account.tokens?.find(
        ({ contract }) => contract.toLowerCase() === deployment.wstETH,
    );

    if (!token) return result;

    return {
        ...result,
        pendingTransaction: {
            ...result.pendingTransaction,
            targets: [],
            tokens: [
                {
                    type: 'sent',
                    standard: token.standard,
                    amount: plan.amount,
                    from: account.descriptor,
                    to: deployment.withdrawalQueue,
                    contract: token.contract,
                    name: token.name,
                    symbol: token.symbol,
                    decimals: token.decimals,
                },
            ],
        },
    };
};
