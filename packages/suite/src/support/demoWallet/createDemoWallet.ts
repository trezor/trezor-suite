import { type SuiteSyncOutput } from '@suite-common/suite-sync-storage';
import { type DeviceWithEmptyPath } from '@suite-common/suite-types';

import { type DemoWalletAccount } from './createDemoWalletAccount';
import { DEMO_BITCOIN_OUTPUT_LABELS, createDemoBitcoinAccounts } from './demoBitcoinWallet';
import { createDemoCardanoAccounts } from './demoCardanoWallet';
import { createDemoEthereumAccounts } from './demoEthereumWallet';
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
 */
export const createDemoWallet = (): DemoWallet => ({
    device: demoWalletDevice,
    accounts: [
        ...createDemoBitcoinAccounts(),
        ...createDemoEthereumAccounts(),
        ...createDemoSolanaAccounts(),
        ...createDemoCardanoAccounts(),
        ...createDemoTronAccounts(),
        ...createDemoRippleAccounts(),
    ],
    outputLabels: DEMO_BITCOIN_OUTPUT_LABELS,
});
