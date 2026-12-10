import type { SuiteState } from './suiteState';

/** The wallet that owns the eth Blockbook mock's account (ETH_MOCKED_ACCOUNT), remembered. */
export const rememberedEvmWallet = {
    name: 'remembered-evm-wallet',
    description: "The eth Blockbook mock's wallet with Ethereum and Polygon on, remembered.",
    model: 'T3W1',
    deviceSetup: {
        mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
    },
    walletPassphrases: [''],
    networks: ['eth', 'pol'],
    backend: { kind: 'mock', symbol: 'eth' },
    seedAccounts: [
        {
            wallet: 0,
            symbol: 'eth',
            descriptor: '0xcb6139253d4fa49712C08BF0Cb4F6ea6c2007bF5',
            path: "m/44'/60'/0'/0/0",
            index: 0,
            accountType: 'normal',
        },
        {
            wallet: 0,
            symbol: 'pol',
            descriptor: '0xcb6139253d4fa49712C08BF0Cb4F6ea6c2007bF5',
            path: "m/44'/60'/0'/0/0",
            index: 0,
            accountType: 'normal',
        },
    ],
} satisfies SuiteState;
