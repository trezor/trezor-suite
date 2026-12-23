// Every descriptor of the demo wallet, and every address made here, holds characters its encoding
// does not have (`0` and `O` in base58, `o` in bech32, `M` in hex). No backend can parse them, so
// they can never match a real wallet, and an account sync stops at its first failed request
// instead of replacing the demo data with what is on chain.

type GetDemoBitcoinAddressParams = {
    accountNumber: 1 | 2 | 3;
    chain: 'receive' | 'change';
    index: number;
};

export const getDemoBitcoinAddress = ({
    accountNumber,
    chain,
    index,
}: GetDemoBitcoinAddressParams) =>
    `bc1qdemoaccount${accountNumber}${chain}${String(index).padStart(2, '0')}`.padEnd(42, 'x');

export const DEMO_BITCOIN_XPUBS = {
    1: 'zpub6DEMO0WALLET0BITCOIN0ACCOUNT01'.padEnd(111, '0'),
    2: 'zpub6DEMO0WALLET0BITCOIN0ACCOUNT02'.padEnd(111, '0'),
    3: 'zpub6DEMO0WALLET0BITCOIN0ACCOUNT03'.padEnd(111, '0'),
} as const;

// The Legacy account of the first account number, next to its native SegWit one.
export const DEMO_BITCOIN_LEGACY_XPUB = 'xpub6DEMO0WALLET0BITCOIN0LEGACY0ACCOUNT01'.padEnd(
    111,
    '0',
);

type GetDemoBitcoinLegacyAddressParams = Pick<GetDemoBitcoinAddressParams, 'chain' | 'index'>;

export const getDemoBitcoinLegacyAddress = ({ chain, index }: GetDemoBitcoinLegacyAddressParams) =>
    `1DEMO0LEGACY0${chain}${String(index).padStart(2, '0')}`.padEnd(34, '0');

export const DEMO_ETHEREUM_ADDRESS = '0xDEMO000000000000000000000000000000000001';
// Calldata is hex, so where a contract call names the account it carries this stand-in.
export const DEMO_ETHEREUM_ADDRESS_IN_CALLDATA = '0xde30000000000000000000000000000000000001';

// The second account number. EVM networks share one address per account number, so Base and
// Ethereum of the first account both use `DEMO_ETHEREUM_ADDRESS`.
export const DEMO_ETHEREUM_SECOND_ADDRESS = '0xDEMO000000000000000000000000000000000002';

export const DEMO_SOLANA_SECOND_ADDRESS = 'DEMO0WALLET0SOLANA0ACCOUNT02'.padEnd(44, '0');
export const DEMO_SOLANA_ADDRESS = 'DEMO0WALLET0SOLANA0ACCOUNT01'.padEnd(44, '0');
export const DEMO_SOLANA_STAKE_ACCOUNT = 'DEMO0WALLET0SOLANA0STAKE0ACCOUNT01'.padEnd(44, '0');

export const DEMO_CARDANO_XPUB = 'demo0wallet0cardano0account01'.padEnd(128, '0');
export const DEMO_CARDANO_STAKE_ADDRESS = 'stake1udemo0wallet0cardano0account01'.padEnd(59, '0');

type GetDemoCardanoAddressParams = {
    chain: 'receive' | 'change';
    index: number;
};

export const getDemoCardanoAddress = ({ chain, index }: GetDemoCardanoAddressParams) =>
    `addr1qdemo0wallet0cardano0${chain}${String(index).padStart(2, '0')}`.padEnd(103, '0');

export const DEMO_TRON_ADDRESS = 'TDEMO0WALLET0TRON0ACCOUNT01'.padEnd(34, '0');
export const DEMO_RIPPLE_ADDRESS = 'rDEMO0WALLET0XRP0ACCOUNT01'.padEnd(34, '0');

// Other parties of the demo history. Those the product spec names are the public example
// addresses it gives; the rest are as unparseable as the wallet's own.
export const DEMO_COUNTERPARTIES = {
    bitcoinSender: 'bc1q9h7garjv9rk5nxs9hfm2f6g3e7wm4fy3s2t5vq',
    bitcoinRecipient: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    bitcoinOther: 'bc1qdemocounterparty'.padEnd(42, 'x'),
    ethereumRecipient: '0x3f5CE5FBFe3E9af3971dD833D26bA9b5C936f0bE',
    // Shares the first and last characters of `ethereumRecipient`, as address poisoning does.
    ethereumLookAlike: '0x3f5ce5A1b2C3D4e5F60718293A4B5c6d7E36f0Be',
    ethereumOther: '0xDEMO00000000000000000000000000000000C0DE',
    solanaOther: 'DEMO0COUNTERPARTY0SOLANA'.padEnd(44, '0'),
    cardanoOther: 'addr1qdemo0counterparty0cardano'.padEnd(103, '0'),
    tronOther: 'TDEMO0COUNTERPARTY0TRON'.padEnd(34, '0'),
    rippleOther: 'rDEMO0COUNTERPARTY0XRP'.padEnd(34, '0'),
} as const;

// Contracts are the real mainnet ones, in the checksum casing Blockbook reports them in.
export const DEMO_CONTRACTS = {
    usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    usdt: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    weth: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    wstEth: '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0',
    lidoReferralStaker: '0xa88f0329C2c4ce51ba3fc619BBf44efE7120Dd0d',
    uniswapRouter: '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45',
    uniswapUsdcWethPool: '0x88e6A0c2dDD26FEEb64F039a2c41296FcB3f5640',
    oneInchRouter: '0x111111125421cA6dc452d289314280a0f8842A65',
    // USDC as Circle issues it on Base and on Solana: the same asset on other networks.
    usdcOnBase: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    usdcOnSolana: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
} as const;
