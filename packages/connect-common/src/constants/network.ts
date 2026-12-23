export const TYPES = {
    bitcoin: 'Bitcoin',
    ethereum: 'Ethereum',
    stellar: 'Stellar',
    cardano: 'Cardano',
    ripple: 'Ripple',
    tron: 'Tron',
    binance: 'Binance',
    solana: 'Solana',
} as const;

export type NetworkType = keyof typeof TYPES;

/** Default derivation of Ethereum and every EVM network which reuses its addresses. */
export const STANDARD_EVM_PATH = "m/44'/60'/0'/0/i";

export const EVM_PATHS = {
    normal: STANDARD_EVM_PATH,
    ledger: "m/44'/60'/i'/0/0",
    legacy: "m/44'/60'/0'/i",
} as const;

export const MODULES = [
    'cardano',
    'ethereum',
    'monero',
    'ripple',
    'solana',
    'stellar',
    'tron',
] as const;

export type ModuleName = (typeof MODULES)[number];
