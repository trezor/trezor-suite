import { type TranslationKey } from '@suite/intl';
import {
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
} from '@suite-common/earn-staking-common';

const EXPIRED_CODES: readonly string[] = [
    STAKING_SIGNING_ERROR_CODES.expired,
    STAKING_PRODUCT_ERROR_CODES.transactionExpired,
];

export const getStakingErrorMessageId = (code: string): TranslationKey =>
    EXPIRED_CODES.includes(code) ? 'TR_TX_EXPIRED_MODAL_TITLE' : 'TR_EARN_YIELD_ERROR_GENERIC';
