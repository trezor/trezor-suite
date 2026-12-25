import { NonEmptyTrimmedString1000, regex } from '@evolu/common';

/**
 * A contact ID as the Trezor shows it. Upper case is the same contact ID in bech32, but it would
 * derive another row ID, and so a second row for one contact.
 */
export const ContactIdColumn = regex(
    'ContactIdColumn',
    /^contact1[0-9a-z]+$/u,
)(NonEmptyTrimmedString1000);
