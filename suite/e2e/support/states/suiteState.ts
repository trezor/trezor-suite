import type { AccountType, NetworkConfig } from '@suite-common/wallet-config';
import type { AccountBase } from '@suite-common/wallet-types';
import type { Model, SetupEmu } from '@trezor/trezor-user-env-link';

import type { SupportedSymbols } from '../mocks/blockBookMock';

/** A network symbol as a plain literal, e.g. 'eth'; tests convert it with `asNetworkSymbol`. */
type StateNetworkSymbol = NetworkConfig['symbol'];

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
    symbol: StateNetworkSymbol;
    descriptor: string;
    path: AccountBase['path'];
    index: number;
    accountType: Extract<AccountType, 'normal' | 'segwit' | 'legacy' | 'taproot'>;
};

/**
 * A named starting state of Suite: the device, its wallets, the networks and the backend. A state file imports types
 * only, so tooling outside this repo's build can load it; see [README.md](./README.md).
 */
export type SuiteState = {
    /** The kebab-case name tooling knows the state by. */
    name: string;
    description: string;
    model: `${Model}`;
    /** The emulator setup; omitted for a state that exists only without a device. */
    deviceSetup?: Pick<SetupEmu, 'mnemonic' | 'passphrase_protection'>;
    /** The wallets to open: the standard one (''), then the passphrases of hidden ones. */
    walletPassphrases: ['', ...string[]];
    /** Network symbols to enable. */
    networks: StateNetworkSymbol[];
    backend: SuiteStateBackend;
    /** The accounts of a remembered wallet, for putting the state into Suite without a device. */
    seedAccounts?: SuiteStateAccount[];
    /** Generated accounts on top of `seedAccounts`, for states about how Suite handles many of them. */
    syntheticAccounts?: { symbol: StateNetworkSymbol; count: number };
};
