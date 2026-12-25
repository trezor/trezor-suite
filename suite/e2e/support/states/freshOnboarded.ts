import type { SuiteState } from './suiteState';

/** A newly onboarded all-all seed with the default networks, on the default backends. */
export const freshOnboarded = {
    name: 'fresh-onboarded',
    description:
        'The all-all seed right after onboarding: the standard wallet, Bitcoin on, the default backends.',
    model: 'T3T1',
    deviceSetup: { mnemonic: 'mnemonic_all' },
    walletPassphrases: [''],
    networks: ['btc'],
    backend: { kind: 'real' },
} satisfies SuiteState;
