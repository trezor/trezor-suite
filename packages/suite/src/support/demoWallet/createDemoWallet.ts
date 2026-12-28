import { type SuiteSyncOutput } from '@suite-common/suite-sync-storage';
import { type DeviceWithEmptyPath } from '@suite-common/suite-types';

import { type DemoWalletAccount } from './createDemoWalletAccount';
import { DEMO_BITCOIN_OUTPUT_LABELS, createDemoBitcoinAccounts } from './demoBitcoinWallet';
import { createDemoCardanoAccounts } from './demoCardanoWallet';
import { createDemoEthereumAccounts } from './demoEthereumWallet';
import { createDemoEvmExtraAccounts } from './demoEvmExtraAccounts';
import { createDemoRippleAccounts } from './demoRippleWallet';
import { createDemoSolanaAccounts } from './demoSolanaWallet';
import { createDemoTronAccounts } from './demoTronWallet';
import { demoWalletDevice } from './demoWalletDevice';

export type DemoWallet = {
    device: DeviceWithEmptyPath;
    accounts: DemoWalletAccount[];
    /** Labels of transaction outputs, in the shape Suite Sync keeps them. */
    outputLabels: SuiteSyncOutput[];
};

/**
 * A wallet with one transaction of every kind the transaction history tells apart, for showing
 * the history without a Trezor. The identifiers in the comments of the fixtures are those of the
 * fixture tables in the product specs: F1 to F26 of the unified transaction history, S1 to S6 of
 * own outputs and change (trezor/trezor-suite#6153).
 *
 * Around those it holds what a multi-chain account needs to be seen: three account numbers (the
 * third one empty), two Bitcoin address types under the first, and USDC on Ethereum, Base and
 * Solana, in the first and in the second account number.
 */
export const createDemoWallet = (): DemoWallet => ({
    device: demoWalletDevice,
    accounts: [
        ...createDemoBitcoinAccounts(),
        ...createDemoEthereumAccounts(),
        ...createDemoEvmExtraAccounts(),
        ...createDemoSolanaAccounts(),
        ...createDemoCardanoAccounts(),
        ...createDemoTronAccounts(),
        ...createDemoRippleAccounts(),
    ],
    outputLabels: DEMO_BITCOIN_OUTPUT_LABELS,
});
