import type {
    BroadcastStepParams,
    StakingBroadcastResult,
} from '@suite-common/earn-staking-common';

import { broadcastSolanaTransaction } from '../../../kits/solana/broadcast';
import type { SolanaKitBlockchainDep } from '../../../kits/solana/types';
import { SOLANA_STAKE_OPERATION_BY_STEP_KIND } from '../constants';
import { parseSolanaStepPayload } from '../types';

export const broadcastSolanaEverstakeNativeStep = (
    { account, step, composedStep, signedStep, isMevProtectionEnabled }: BroadcastStepParams,
    deps: SolanaKitBlockchainDep,
): Promise<StakingBroadcastResult> =>
    broadcastSolanaTransaction(
        {
            account,
            composedStep,
            signedStep,
            isMevProtectionEnabled,
            stakeOperation: SOLANA_STAKE_OPERATION_BY_STEP_KIND[parseSolanaStepPayload(step).kind],
        },
        deps,
    );
