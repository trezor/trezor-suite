import type { StakingOperationOptions } from '@suite-common/earn-staking-common';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    isCardanoDrepIdCip129,
} from '@trezor/network-cardano-suite-common';

import { CARDANO_CURRENT_DREP_OPTION, CARDANO_DREP_OPTION_KEY } from './constants';

/** The vote a delegation or a vote names: the key's current vote, or a DRep by its id. */
export type CardanoDrepOption = { kind: 'current' } | { kind: 'drep'; drepId: string };

export const toCardanoDrepOptions = (option: CardanoDrepOption): StakingOperationOptions => ({
    [CARDANO_DREP_OPTION_KEY]:
        option.kind === 'current' ? CARDANO_CURRENT_DREP_OPTION : option.drepId,
});

export type CardanoDrepChoice =
    CardanoDrepOption | { kind: 'absent' } | { kind: 'invalid' } | { kind: 'unknown-option' };

// A legacy CIP-105 id spells a key and a script DRep alike, so the vote could name a DRep
// that is not registered; only the canonical CIP-129 id is taken, as the legacy form did.
const isSupportedDrepId = (drepId: string): boolean =>
    drepId === CARDANO_ALWAYS_ABSTAIN_DREP_ID ||
    drepId === CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID ||
    isCardanoDrepIdCip129(drepId);

export const getCardanoDrepChoice = (options: StakingOperationOptions): CardanoDrepChoice => {
    const { [CARDANO_DREP_OPTION_KEY]: value, ...otherOptions } = options;

    if (Object.keys(otherOptions).length > 0) {
        return { kind: 'unknown-option' };
    }

    if (value === undefined) {
        return { kind: 'absent' };
    }

    if (value === CARDANO_CURRENT_DREP_OPTION) {
        return { kind: 'current' };
    }

    if (typeof value === 'string' && isSupportedDrepId(value)) {
        return { kind: 'drep', drepId: value };
    }

    return { kind: 'invalid' };
};
