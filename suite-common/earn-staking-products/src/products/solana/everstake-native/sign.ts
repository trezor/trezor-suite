import type { SignStepParams, SignedStakingStep } from '@suite-common/earn-staking-common';

import { type CreateSolanaStepBuildParams, createSolanaStepBuild } from './build';
import { signSolanaTransaction } from '../../../kits/solana/sign';
import type { SolanaKitDeps } from '../../../kits/solana/types';
import { parseSolanaStepPayload } from '../types';

export type SignSolanaEverstakeNativeStepParams = SignStepParams &
    Pick<CreateSolanaStepBuildParams, 'validator' | 'voteAccounts' | 'sdkSource'>;

export const signSolanaEverstakeNativeStep = (
    {
        account,
        step,
        composedStep,
        runOnDevice,
        validator,
        voteAccounts,
        sdkSource,
    }: SignSolanaEverstakeNativeStepParams,
    deps: SolanaKitDeps,
): Promise<SignedStakingStep> =>
    signSolanaTransaction(
        {
            account,
            build: createSolanaStepBuild({
                account,
                payload: parseSolanaStepPayload(step),
                validator,
                voteAccounts,
                sdkSource,
            }),
            composedStep,
            runOnDevice,
        },
        deps,
    );
