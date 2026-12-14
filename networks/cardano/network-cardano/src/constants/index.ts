export const CARDANO_DECIMALS = 6;
export const LOVELACE_UNIT = 'lovelace';

// A transaction is valid until this many slots past the slot it is planned in; a slot is a second.
export const CARDANO_TX_TTL_SLOTS = 7200;
// How long a signed transaction may wait for its push: four fifths of its time to live, so the
// push still lands before the transaction expires.
export const CARDANO_TX_VALIDITY_MS = (CARDANO_TX_TTL_SLOTS * 1000 * 4) / 5;
