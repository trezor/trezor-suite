import { type TranslationKey } from '@suite/intl';

import { type MoveBlockReason, type MoveWarning } from './moveChecks';

// Keyed by every code, so a new check fails to compile until it has words.
export const MOVE_BLOCKED_MESSAGES: Record<MoveBlockReason, TranslationKey> = {
    'destination-network-missing': 'TR_NS_MOVE_BLOCKED_NETWORK_MISSING',
    'no-coin-for-fee': 'TR_NS_MOVE_BLOCKED_NO_FEE_COIN',
    'below-minimum-first-amount': 'TR_NS_MOVE_BLOCKED_MINIMUM',
    'destination-trustline-missing': 'TR_NS_MOVE_BLOCKED_TRUSTLINE',
    'nothing-to-move': 'TR_NS_MOVE_BLOCKED_NOTHING',
    'amount-above-spendable': 'TR_NS_MOVE_BLOCKED_AMOUNT',
};

export const MOVE_WARNING_MESSAGES: Record<MoveWarning, TranslationKey> = {
    'first-token-move-costs-more': 'TR_NS_MOVE_WARNING_FIRST_TOKEN',
    'token-carries-coin': 'TR_NS_MOVE_WARNING_CARRIES_COIN',
    'first-move-has-minimum': 'TR_NS_MOVE_WARNING_MINIMUM',
    'bitcoin-may-carry-inscriptions': 'TR_NS_MOVE_WARNING_INSCRIPTIONS',
    'token-may-charge-transfer-fee': 'TR_NS_MOVE_WARNING_TRANSFER_FEE',
};

// Whose name a blocked message is about: the account that lacks something.
export const MOVE_BLOCKED_ABOUT_SOURCE: readonly MoveBlockReason[] = [
    'no-coin-for-fee',
    'nothing-to-move',
    'amount-above-spendable',
];
