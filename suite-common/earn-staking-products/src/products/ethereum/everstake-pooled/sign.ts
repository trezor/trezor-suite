import { type SignStepParams, type SignedStakingStep } from '@suite-common/earn-staking-common';

import { signEvmTransaction } from '../../../kits/evm/sign';
import { type EvmKitDeps } from '../../../kits/evm/types';

export const signEthereumEverstakePooledStep = (
    params: SignStepParams,
    deps: EvmKitDeps,
): Promise<SignedStakingStep> => signEvmTransaction(params, deps);
