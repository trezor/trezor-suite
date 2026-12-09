// The Solana backend fetches at most this many signatures per address (the account and each token account).
export const SOLANA_TX_HISTORY_LIMIT = 100;

export const isSolanaTxHistoryLimited = (historyTotal: number) =>
    historyTotal >= SOLANA_TX_HISTORY_LIMIT;
