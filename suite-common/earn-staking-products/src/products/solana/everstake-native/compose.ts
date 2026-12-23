import type {
    ComposeStepParams,
    ComposedStakingStep,
    StakingProductLimits,
    StakingStepOutput,
    StakingStepReview,
} from '@suite-common/earn-staking-common';

import { type CreateSolanaStepBuildParams, createSolanaStepBuild } from './build';
import { composeSolanaTransaction } from '../../../kits/solana/compose';
import { type SolanaKitBackendDeps, parseSolanaUnsignedTx } from '../../../kits/solana/types';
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
    deps: SolanaKitBackendDeps,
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

    // The review shows what the transaction moves, as the device does. A stake funds a new stake
    // account with its rent. The runtime takes at most 16 stake accounts: an unstake deactivates
    // less than asked when the stake is spread over more, and a withdrawal takes whole accounts,
    // rent included. The position keeps showing the stake.
    const meta =
        composed.unsignedTx === null ? null : parseSolanaUnsignedTx(composed.unsignedTx).meta;
    const outputs =
        meta === null
            ? composed.outputs
            : [{ address: account.descriptor, amount: meta.deviceAmountLamports }];

    if (payload.kind === 'stake') {
        const feeLevels = withMaxStakeAmounts({
            feeLevels: composed.feeLevels,
            availableBalance: account.availableBalance,
            limits,
        });

        return { ...composed, feeLevels, outputs };
    }

    if (payload.kind === 'unstake' && meta !== null) {
        const review: StakingStepReview = meta.hasSplitInstruction
            ? 'device-only'
            : 'app-and-device';

        return { ...composed, outputs, review };
    }

    return { ...composed, outputs };
};
