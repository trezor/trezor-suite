import type { StakingOperationOptions } from './stakingOperation';

export const CARDANO_DREP_OPTION_KEY = 'drep';
export const CARDANO_CURRENT_DREP_OPTION = 'current';

/** The vote a Cardano delegation or vote names: the key's current vote, or a DRep by its id. */
export type CardanoDrepOption = { kind: 'current' } | { kind: 'drep'; drepId: string };

// Built here, where a form may import it; the Cardano products parse it and decide the vote.
export const toCardanoDrepOptions = (option: CardanoDrepOption): StakingOperationOptions => ({
    [CARDANO_DREP_OPTION_KEY]:
        option.kind === 'current' ? CARDANO_CURRENT_DREP_OPTION : option.drepId,
});
