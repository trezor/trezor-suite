import {
    type BroadcastStepParams,
    type StakingBroadcastResult,
} from '@suite-common/earn-staking-common';

import { broadcastEvmTransaction } from '../../../kits/evm/broadcast';
import { type EvmKitBlockchainDep } from '../../../kits/evm/types';

export const broadcastEthereumEverstakePooledStep = (
    params: BroadcastStepParams,
    deps: EvmKitBlockchainDep,
): Promise<StakingBroadcastResult> => broadcastEvmTransaction(params, deps);
