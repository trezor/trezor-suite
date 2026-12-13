import type { SignStepParams, SignedStakingStep } from '@suite-common/earn-staking-common';

import { type CreateSolanaStepBuildParams, createSolanaStepBuild } from './build';
import { parseSolanaStepPayload } from './types';
import { signSolanaTransaction } from '../../kits/solana/sign';
import type { SolanaKitDeps } from '../../kits/solana/types';

export type SignSolanaStepParams = SignStepParams &
    Pick<CreateSolanaStepBuildParams, 'validator' | 'voteAccounts' | 'sdkSource'>;

export const signSolanaStep = (
    {
        account,
        step,
        composedStep,
        device,
        chunkify,
        isCancelled,
        validator,
        voteAccounts,
        sdkSource,
    }: SignSolanaStepParams,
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
            device,
            chunkify,
            isCancelled,
        },
        deps,
    );
