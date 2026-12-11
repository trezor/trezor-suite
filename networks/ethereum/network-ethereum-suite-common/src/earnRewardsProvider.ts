import {
    type EthereumNetworkSymbol,
    isSupportedEthereumNetwork,
} from '@trezor/network-ethereum-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const EARN_YIELD_CLAIM_PROVIDER = 'Merkl.xyz';

const MERKL_XYZ_CONTRACT: Partial<Record<EthereumNetworkSymbol, `0x${string}`>> = {
    eth: '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae',
    arb: '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae',
    base: '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae',
    op: '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae',
};

const getMerklContractAddress = (symbol: EthereumNetworkSymbol) => MERKL_XYZ_CONTRACT[symbol];

export const getEarnYieldClaimContractAddress = (networkSymbol: NetworkSymbol) =>
    isSupportedEthereumNetwork(networkSymbol) ? getMerklContractAddress(networkSymbol) : undefined;

// Claims must remain available after a vault leaves the worker's current offer, so only the
// claim contract determines support, independently of the platform, debug mode or offered vaults.
export const isEarnYieldClaimSupported = (networkSymbol: NetworkSymbol): boolean =>
    getEarnYieldClaimContractAddress(networkSymbol) !== undefined;
