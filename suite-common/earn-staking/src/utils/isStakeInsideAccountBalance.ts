import { getNetworkType } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

/**
 * Whether the network's stake stays inside the account balance, as a Cardano delegation does: the
 * whole balance stays spendable, and the stake is no amount on top of it.
 */
export const isStakeInsideAccountBalance = (networkSymbol: NetworkSymbol) =>
    getNetworkType(networkSymbol) === 'cardano';
