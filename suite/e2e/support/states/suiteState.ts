import type { Model, SetupEmu } from '@trezor/trezor-user-env-link';

import type { SupportedSymbols } from '../mocks/blockBookMock';

/**
 * The backend a state's networks talk to: trezor-suite's Blockbook mock for one network, the regtest chain, or the
 * app's default backends.
 */
export type SuiteStateBackend =
    | { kind: 'mock'; symbol: SupportedSymbols }
    | { kind: 'regtest'; fundBtc?: string }
    | { kind: 'real' };

/**
 * An account of a remembered wallet, by its public descriptor, so the state can be put into Suite without the device.
 */
export type SuiteStateAccount = {
    /** Index into `walletPassphrases`: the wallet the account belongs to. */
    wallet: number;
    symbol: string;
    descriptor: string;
    path: string;
    index: number;
    accountType: 'normal' | 'segwit' | 'legacy' | 'taproot';
};

/**
 * A named starting state of Suite: the device, its wallets, the networks and the backend.
 *
 * Tests take the parts they need, e.g. `test.use({ deviceSetup: state.deviceSetup })` and the networks for
 * `settingsPage.changeNetworks`. Agent tooling applies the same state to a running Suite, on the emulator or, with
 * `seedAccounts`, as a remembered wallet without a device. A state file imports types only, so it loads outside this
 * repo's build (Node strips the types).
 */
export type SuiteState = {
    /** The kebab-case name tooling knows the state by. */
    name: string;
    description: string;
    model: `${Model}`;
    /** The emulator setup; omitted for a state that exists only without a device. */
    deviceSetup?: Pick<SetupEmu, 'mnemonic' | 'passphrase_protection'>;
    /** The wallets to open: '' is the standard wallet, any other value the passphrase of a hidden one. */
    walletPassphrases: string[];
    /** Network symbols to enable, e.g. 'eth' (tests convert them with `asNetworkSymbol`). */
    networks: string[];
    backend: SuiteStateBackend;
    /** The accounts of a remembered wallet, for putting the state into Suite without a device. */
    seedAccounts?: SuiteStateAccount[];
    /** Generated accounts on top of `seedAccounts`, for states about how Suite handles many of them. */
    syntheticAccounts?: { symbol: string; count: number };
};
