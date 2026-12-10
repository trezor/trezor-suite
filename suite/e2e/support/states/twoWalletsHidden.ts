import type { SuiteState } from './suiteState';

/** The eth Blockbook mock's wallet with a hidden wallet next to the standard one. */
export const twoWalletsHidden = {
    name: 'two-wallets-hidden',
    description:
        "The eth Blockbook mock's wallet, standard and hidden (passphrase 'connect-sync'), Ethereum on.",
    model: 'T3W1',
    deviceSetup: {
        mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        passphrase_protection: true,
    },
    walletPassphrases: ['', 'connect-sync'],
    networks: ['eth'],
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
            wallet: 1,
            symbol: 'eth',
            descriptor: '0xA094F3FC9C04F0b0982c4a2f8A2a2e994003d3fa',
            path: "m/44'/60'/0'/0/0",
            index: 0,
            accountType: 'normal',
        },
    ],
} satisfies SuiteState;
