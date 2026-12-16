// Docs regarding solana programs: https://spl.solana.com/
// Token program docs: https://spl.solana.com/token
export const TOKEN_PROGRAM_PUBLIC_KEY = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
// Token 2022 program docs: https://spl.solana.com/token-2022
export const TOKEN_2022_PROGRAM_PUBLIC_KEY = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
// Associated token program docs: https://spl.solana.com/associated-token-account
export const ASSOCIATED_TOKEN_PROGRAM_PUBLIC_KEY = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
// System program docs: https://docs.solana.com/developing/runtime-facilities/programs#system-program
export const SYSTEM_PROGRAM_PUBLIC_KEY = '11111111111111111111111111111111';
// WSOL transfers are denoted as transfers of SOL as well as WSOL, so we use this to filter out SOL values
// when parsing tx effects.
export const WSOL_MINT = 'So11111111111111111111111111111111111111112';
export const STAKE_PROGRAM_PUBLIC_KEY = 'Stake11111111111111111111111111111111111111';
export const COMPUTE_BUDGET_PROGRAM_ID = 'ComputeBudget111111111111111111111111111111';
export const SERUM_ASSET_OWNER_PROGRAM_ID = '4MNPdKu9wFMvEeZBMt3Eipfs5ovVWTJb31pEXDJAAxX5';
export const SERUM_ASSET_OWNER_PHANTOM_DEPLOYMENT_PROGRAM_ID =
    'DeJBGdMFa1uynnnKiwrVioatTuHmNLpyFKnmB5kaFdzQ';
export const MEMO_V3_PROGRAM_PUBLIC_KEY = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const MEMO_PROGRAM_PUBLIC_KEY_V1 = 'Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo';

export const SOLANA_DECIMALS = 9;

export const SOLANA_SLOT_TIME_MS = 200;
export const SOLANA_BLOCKHASH_VALIDITY_BLOCKS = 150;
export const SOLANA_BLOCKHASH_VALIDITY_MS = SOLANA_BLOCKHASH_VALIDITY_BLOCKS * SOLANA_SLOT_TIME_MS;
// How long a signed transaction may wait for its push: four fifths of the
// blockhash validity, so the push still lands before the blockhash expires.
export const SOLANA_TX_VALIDITY_MS = (SOLANA_BLOCKHASH_VALIDITY_MS * 4) / 5;

// genesisHash is a reliable identifier of the network.
export const SOLANA_MAINNET_GENESIS_HASH = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';

// Ceiling passed to getTransaction as `maxSupportedTransactionVersion`. A transaction at or below
// it comes back parsed; anything above it comes back as JSON-RPC error -32015, not as null. That
// error is why this was raised from 0: a single v1 transaction anywhere in an account's history
// failed the whole page (#32345).
//
// Raising it further is not free. The ceiling is a promise that we can present what the node hands
// back, so it must stay at the highest version `solanaUtils.transformTransaction` understands, not
// at the highest version that exists. Set it above that and the failure moves from a page that does
// not load to transactions that render wrongly, which is worse and much quieter.
//
// Kept apart from kit's MAX_SUPPORTED_TRANSACTION_VERSION even though both are 1 today: that one is
// what kit's own codecs can decode, this one is what we ask the node for. v1 is valid here because
// kit's rpc-types accepts it as a `maxSupportedTransactionVersion`.
export const RPC_MAX_SUPPORTED_TRANSACTION_VERSION = 1;

// `confirmed` is deprecated by Alpenglow: https://solana.com/upgrades/alpenglow
export const RPC_COMMITMENT = 'finalized';

// The codes a failed push is reported under. They carry the blockchain-link prefix because the
// worker forwards an error's code only under it, so a caller can tell the cases apart.
export const SOLANA_PUSH_ERROR_CODES = {
    /** The blockhash expired with the transaction nowhere on chain: it can never land. */
    blockhashExpired: 'blockchain_link/solana_blockhash_expired',
    /**
     * The backend refused the send over HTTP (a 4xx other than 408, such as 429 or 403), or refused
     * it as expired and then could not read its ledger: this push did not send it.
     */
    connectionLost: 'blockchain_link/solana_connection_lost',
    /**
     * The transaction may have been sent: the node accepted it, or the answer to the send was lost
     * (no answer, or an HTTP 408 or 5xx). Whether it landed could not be checked, so it may still land.
     */
    confirmationUnknown: 'blockchain_link/solana_confirmation_unknown',
    /** The transaction landed and failed: its fee is paid, its instructions are not applied. */
    transactionFailed: 'blockchain_link/solana_transaction_failed',
} as const;

export type SolanaPushErrorCode =
    (typeof SOLANA_PUSH_ERROR_CODES)[keyof typeof SOLANA_PUSH_ERROR_CODES];

// What a failed push tells the user under each code: the send form shows the message as it is, so
// one outcome reads the same wherever the push ended.
export const SOLANA_PUSH_ERROR_MESSAGES = {
    [SOLANA_PUSH_ERROR_CODES.blockhashExpired]:
        'The transaction expired before it could be confirmed. Please try again.',
    [SOLANA_PUSH_ERROR_CODES.connectionLost]:
        'Solana backend connection failure. The backend might be inaccessible or the connection is unstable.',
    [SOLANA_PUSH_ERROR_CODES.confirmationUnknown]:
        'The transaction may have been sent, but its confirmation could not be verified. Check the account history before sending it again.',
    [SOLANA_PUSH_ERROR_CODES.transactionFailed]: 'The transaction landed on chain and failed.',
} as const satisfies Record<SolanaPushErrorCode, string>;

// The confirmation loop: one status read per interval, given up after this many failed reads in
// a row, and over as a whole once a landed transaction would long have finalized. A landed
// transaction finalizes about 13 s after it lands, and it lands within the blockhash validity or
// never: past twice that, the backend is not answering for it.
export const SOLANA_CONFIRMATION_POLL_INTERVAL_MS = 2_000;

export const SOLANA_CONFIRMATION_MAX_POLL_FAILURES = 5;

export const SOLANA_CONFIRMATION_TIMEOUT_MS = SOLANA_BLOCKHASH_VALIDITY_MS * 2;

export const MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT = 16;
export const MAX_CLAIM_ACCOUNTS = 16;

export const MIN_STAKE_DELEGATION = 1_000_000_000n;

// https://www.solana-program.com/docs/memo
export const SOLANA_MEMO_MAX_BYTES = 566;

export const tokenProgramNames = ['spl-token', 'spl-token-2022'] as const;

export const tokenProgramsInfo = {
    'spl-token': {
        publicKey: TOKEN_PROGRAM_PUBLIC_KEY,
        tokenStandard: 'SPL',
    },
    'spl-token-2022': {
        publicKey: TOKEN_2022_PROGRAM_PUBLIC_KEY,
        tokenStandard: 'SPL-2022',
    },
} as const;

export enum Network {
    Mainnet = 'mainnet-beta',
    Devnet = 'devnet',
}
