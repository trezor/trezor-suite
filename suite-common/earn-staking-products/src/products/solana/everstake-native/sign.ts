import type { SignStepParams, SignedStakingStep } from '@suite-common/earn-staking-common';

import { type CreateSolanaStepBuildParams, createSolanaStepBuild } from './build';
import { signSolanaTransaction } from '../../../kits/solana/sign';
import type { SolanaKitDeps } from '../../../kits/solana/types';
import { parseSolanaStepPayload } from '../types';

export type SignSolanaEverstakeNativeStepParams = SignStepParams &
    Pick<CreateSolanaStepBuildParams, 'voteAccount' | 'voteAccounts' | 'sdkSource'>;

export const signSolanaEverstakeNativeStep = (
    {
        account,
        step,
        composedStep,
        runOnDevice,
        voteAccount,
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
                voteAccount,
                voteAccounts,
                sdkSource,
            }),
            composedStep,
            runOnDevice,
        },
        deps,
    );
