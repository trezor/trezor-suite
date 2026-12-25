import type { SuiteState } from './suiteState';

/** The all-all seed on the regtest chain, its first account funded. */
export const regtestFunded = {
    name: 'regtest-funded',
    description: "The all-all seed on regtest with 1 BTC sent to its first account's address.",
    model: 'T3T1',
    deviceSetup: { mnemonic: 'mnemonic_all' },
    walletPassphrases: [''],
    networks: ['regtest'],
    backend: { kind: 'regtest', fundBtc: '1' },
} satisfies SuiteState;
