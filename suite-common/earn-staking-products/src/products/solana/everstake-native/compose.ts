import type {
    ComposeStepParams,
    ComposedStakingStep,
    StakingProductLimits,
    StakingStepOutput,
    StakingStepReview,
} from '@suite-common/earn-staking-common';

import { type CreateSolanaStepBuildParams, createSolanaStepBuild } from './build';
import { composeSolanaTransaction } from '../../../kits/solana/compose';
import { type SolanaKitBlockchainDep, parseSolanaUnsignedTx } from '../../../kits/solana/types';
import { withMaxStakeAmounts } from '../../../utils/getMaxStakeAmount';
import { ZERO_STAKING_AMOUNT } from '../../../utils/stakingAmounts';
import { type SolanaStepPayload, parseSolanaStepPayload } from '../types';

export type ComposeSolanaEverstakeNativeStepParams = ComposeStepParams &
    Pick<CreateSolanaStepBuildParams, 'voteAccount' | 'voteAccounts' | 'sdkSource'> & {
        limits: StakingProductLimits;
    };

// A stake takes its amount from the balance; an unstake and a withdrawal
// move stake the balance does not hold, so only their fee is checked.
const getSpentFromBalance = (payload: SolanaStepPayload) =>
    payload.kind === 'stake' ? payload.amount : ZERO_STAKING_AMOUNT;

export const composeSolanaEverstakeNativeStep = async (
    {
        account,
        step,
        voteAccount,
        voteAccounts,
        sdkSource,
        limits,
    }: ComposeSolanaEverstakeNativeStepParams,
    deps: SolanaKitBlockchainDep,
): Promise<ComposedStakingStep> => {
    const payload = parseSolanaStepPayload(step);

    const output = {
        address: account.descriptor,
        amount: payload.amount,
    } satisfies StakingStepOutput;

    const composed = await composeSolanaTransaction(
        {
            account,
            build: createSolanaStepBuild({
                account,
                payload,
                voteAccount,
                voteAccounts,
                sdkSource,
            }),
            outputs: [output],
            spentFromBalance: getSpentFromBalance(payload),
        },
        deps,
    );

    if (payload.kind === 'stake') {
        const feeLevels = withMaxStakeAmounts({
            feeLevels: composed.feeLevels,
            availableBalance: account.availableBalance,
            limits,
        });

        return { ...composed, feeLevels };
    }

    // The runtime takes at most 16 stake accounts: an unstake deactivates less than asked when the
    // stake is spread over more, and a withdrawal takes whole accounts, rent included. The review
    // shows what the transaction moves, the request whenever no cap is hit, while the position
    // keeps showing the stake.
    if (composed.unsignedTx !== null) {
        const { meta } = parseSolanaUnsignedTx(composed.unsignedTx);
        const outputs = [{ address: account.descriptor, amount: meta.deviceAmountLamports }];

        if (payload.kind === 'withdraw') {
            return { ...composed, outputs };
        }

        const review: StakingStepReview = meta.hasSplitInstruction
            ? 'device-only'
            : 'app-and-device';

        return { ...composed, outputs, review };
    }

    return composed;
};
