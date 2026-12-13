import type { StakingAccount, StakingAmount } from '@suite-common/earn-staking-common';
import { SOLANA_DECIMALS } from '@trezor/network-solana/constants';
import { BigNumber } from '@trezor/utils';

import type { SolanaStakingBuild } from '../../../kits/solana/types';
import type { SolanaStepPayload } from '../types';

// The runtime takes the amount in SOL, as the forms handed it over; the shift loses nothing.
export const lamportsToSol = (lamports: StakingAmount): string =>
    new BigNumber(lamports).shiftedBy(-SOLANA_DECIMALS).toFixed();

export type CreateSolanaStepBuildParams = {
    account: StakingAccount;
    payload: SolanaStepPayload;
    /** The vote account the product delegates to. */
    voteAccount: string;
    /** The product's vote accounts, whose stake accounts an unstake and a withdrawal take. */
    voteAccounts: readonly string[];
    /** The Everstake SDK source the stake account seed attributes the stake to */
    sdkSource: string;
};

// What the kit builds for a step, through the runtime's prepare functions
// the legacy paths used, so a refusal comes back with the codes they mapped.
export const createSolanaStepBuild =
    ({
        account,
        payload,
        voteAccount,
        voteAccounts,
        sdkSource,
    }: CreateSolanaStepBuildParams): SolanaStakingBuild =>
    ({ runtime, connection, estimatedFee }) => {
        const from = account.descriptor;

        switch (payload.kind) {
            case 'stake':
                return runtime.prepareStakeSolTx({
                    from,
                    amount: lamportsToSol(payload.amount),
                    connection,
                    validator: runtime.address(voteAccount),
                    estimatedFee,
                    source: sdkSource,
                });
            case 'unstake':
                return runtime.prepareUnstakeSolTx({
                    from,
                    amount: lamportsToSol(payload.amount),
                    connection,
                    validator: runtime.address(voteAccount),
                    estimatedFee,
                    source: sdkSource,
                    voteAccounts,
                });
            case 'withdraw':
                return runtime.prepareClaimSolTx({ from, connection, estimatedFee, voteAccounts });
        }
    };
