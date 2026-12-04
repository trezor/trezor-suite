import type { TrezorConnectAccount } from './account';
import type { TrezorConnectBitcoin } from './bitcoin';
import type { TrezorConnectCardano } from './cardano';
import type { TrezorConnectDevice } from './device';
import type { TrezorConnectEthereum } from './ethereum';
import type { TrezorConnectMonero } from './monero';
import type { TrezorConnectNostr } from './nostr';
import type { TrezorConnectPopupMethods } from './popup';
import type { TrezorConnectPrivilegedMethods } from './privileged';
import type { TrezorConnectRipple } from './ripple';
import type { TrezorConnectSolana } from './solana';
import type { TrezorConnectStellar } from './stellar';
import type { TrezorConnectTron } from './tron';

// The methods Connect core implements for every API: hosts call them through Trezor Suite and Suite
// calls them itself. The explicit intersection prevents TypeScript from expanding the entire callable
// API in the generated declaration.
export type TrezorConnectCallable = TrezorConnectDevice &
    TrezorConnectAccount &
    TrezorConnectBitcoin &
    TrezorConnectEthereum &
    TrezorConnectCardano &
    TrezorConnectMonero &
    TrezorConnectRipple &
    TrezorConnectSolana &
    TrezorConnectStellar &
    TrezorConnectTron &
    TrezorConnectNostr;

// The methods hosts call, all of them served through Trezor Suite.
export type TrezorConnectHostMethods = TrezorConnectCallable & TrezorConnectPopupMethods;

// The methods Connect core implements, called by Trezor Suite.
export type TrezorConnectCoreMethods = TrezorConnectCallable & TrezorConnectPrivilegedMethods;

// Every method of any API.
export type TrezorConnectMethods = TrezorConnectHostMethods & TrezorConnectPrivilegedMethods;
