export const TRON_DECIMALS = 6;

// Tron protocol constant: 1000 SUN per byte, charged when available bandwidth is insufficient
export const TRON_BANDWIDTH_SUN_PRICE = 1000;

// DATA_HEX_PROTOBUF_EXTRA + MAX_RESULT_SIZE_IN_TX + A_SIGNATURE
export const TRON_BANDWIDTH_FORMULA_OVERHEAD = 3 + 64 + 67;

// A memo attaches a flat fee on top of the bandwidth price.
export const TRON_MEMO_FEE_SUN = 1_000_000;

export const TRON_MAX_FEE_LIMIT_SUN = 15_000_000_000;

// The `getCreateAccountFee` chain parameter: a transfer that activates the recipient account
// is charged this flat fee instead of the per-byte bandwidth price, and only staked bandwidth
// (never the free daily allotment) can cover it.
export const TRON_CREATE_ACCOUNT_FEE_SUN = 100_000;

// The `getCreateNewAccountFeeInSystemContract` chain parameter: a flat 1 TRX burned when a
// transfer activates a not-yet-existing recipient account. This is separate from — and charged
// on top of — the bandwidth cost above (`TRON_CREATE_ACCOUNT_FEE_SUN`).
export const TRON_ACCOUNT_ACTIVATION_FEE_SUN = 1_000_000;

// Transaction data has a 16kB limit for protobuf single message encoding in firmware.
// For UTF-16 encoding: 16384 B / 2 = 8192 B
export const TRON_DATA_MAX_BYTES = 8192;

export const TRON_NOTE_MAX_BYTES = 512;

// The block a staking contract is composed on to learn its bandwidth before the real block is read.
export const TRON_DUMMY_BLOCK_HASH = '0'.repeat(64);
export const TRON_DUMMY_BLOCK_HEIGHT = 0;

// Connect stamps a composed transaction with this validity from its timestamp.
export const TRON_TX_EXPIRATION_MS = 60 * 60 * 1000;
// How long a signed transaction may wait for its push: four fifths of its validity, so the push
// still lands before the transaction expires.
export const TRON_TX_VALIDITY_MS = (TRON_TX_EXPIRATION_MS * 4) / 5;
