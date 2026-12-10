import type { SuiteState } from './suiteState';

/** A remembered wallet with many generated Ethereum accounts, for lists, switching and rendering at scale. */
export const syntheticManyAccounts = {
    name: 'synthetic-many-accounts',
    description:
        'A remembered all-all wallet with 60 generated Ethereum accounts; it exists only without a device.',
    model: 'T3T1',
    walletPassphrases: [''],
    networks: ['eth'],
    backend: { kind: 'mock', symbol: 'eth' },
    seedAccounts: [
        {
            wallet: 0,
            symbol: 'eth',
            descriptor: '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8',
            path: "m/44'/60'/0'/0/0",
            index: 0,
            accountType: 'normal',
        },
    ],
    syntheticAccounts: { symbol: 'eth', count: 59 },
} satisfies SuiteState;
