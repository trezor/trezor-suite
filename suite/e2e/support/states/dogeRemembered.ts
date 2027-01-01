import type { SuiteState } from './suiteState';

/** The wallet that owns the doge Blockbook mock's account, remembered. */
export const dogeRemembered = {
    name: 'doge-remembered',
    description: "The doge Blockbook mock's wallet with Dogecoin on, remembered.",
    model: 'T3W1',
    deviceSetup: {
        mnemonic: 'fantasy auto fancy access ring spring patrol expect common tape talent annual',
    },
    walletPassphrases: [''],
    networks: ['doge'],
    backend: { kind: 'mock', symbol: 'doge' },
    seedAccounts: [
        {
            wallet: 0,
            symbol: 'doge',
            descriptor:
                'dgub8rE9bgXY9DuS9fvhBMshxu6auWGdAcD9P6weqZrqnLx13edD963SB3kjHBTWYWBWErhpLW9SkopNwx7zLdvDt1nySVb8qj8zR95iH4578JN',
            path: "m/44'/3'/0'",
            index: 0,
            accountType: 'normal',
        },
    ],
} satisfies SuiteState;
