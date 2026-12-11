// How long a pending transaction the app adds itself is kept until the backend reports it.
export const PENDING_TRANSACTION_TTL_SECONDS = 15 * 60;

// Cardano's average block interval, not reported by @trezor/connect.
export const CARDANO_BLOCK_TIME_SECONDS = 20;

// A Stellar ledger closes about every five seconds.
export const STELLAR_LEDGER_CLOSE_SECONDS = 5;

type GetPendingTransactionDeadlineParams = {
    blockHeight: number;
    blockTimeSeconds: number;
};

export const getPendingTransactionDeadline = ({
    blockHeight,
    blockTimeSeconds,
}: GetPendingTransactionDeadlineParams): number =>
    blockHeight + Math.ceil(PENDING_TRANSACTION_TTL_SECONDS / blockTimeSeconds);
