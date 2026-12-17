import { type WalletSettings } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { type StorageLoadPayload } from '#src/storage/StorageLoadPayload';
import { createEmptyStoragePayload } from '#src/storage/createEmptyStoragePayload';

import { type DemoWallet } from './createDemoWallet';
import { createDemoWalletHistoricRates } from './createDemoWalletHistoricRates';
import { DEMO_WALLET_STATIC_SESSION_ID } from './demoWalletDevice';

/**
 * What the running session holds of the slices `@storage/load` replaces as a whole. Storage saves
 * each of these three whole again on the next device event, so loading them empty would wipe the
 * stored THP credentials, Bluetooth devices and device checks with the first Trezor plugged in.
 */
export type DemoWalletSessionSlices = Pick<
    StorageLoadPayload,
    'thp' | 'bluetooth' | 'persistentDeviceData'
>;

export type CreateDemoWalletStoragePayloadParams = {
    demoWallet: DemoWallet;
    walletSettings: WalletSettings;
    sessionSlices: DemoWalletSessionSlices;
};

// The dust detector reads a transaction that moves nothing as a dust-sized movement, so it flags
// a contract deployment and a transaction of unknown type as suspicious. The demo marks these as
// recognised, the way a user would, so that it can show their own rows.
const isFlaggedForMovingNothing = ({ type }: WalletAccountTransaction) =>
    type === 'contract' || type === 'unknown';

/**
 * A `@storage/load` payload that swaps the wallets for the demo wallet. The action replaces the
 * devices and the accounts in memory and nothing listens to it to write to the database, so a
 * reload brings the stored wallets back.
 */
export const createDemoWalletStoragePayload = ({
    demoWallet: { device, accounts },
    walletSettings,
    sessionSlices,
}: CreateDemoWalletStoragePayloadParams): StorageLoadPayload => {
    const defaults = createEmptyStoragePayload();
    const demoNetworkSymbols = new Set(accounts.map(({ account }) => account.symbol));

    return {
        ...defaults,
        ...sessionSlices,
        walletSettings: {
            ...walletSettings,
            // An account shows only while its network is enabled. Loading the settings saves
            // nothing, unlike `changeNetworks`; a later change of another wallet setting still
            // saves the whole slice, these networks included.
            enabledNetworks: defaults.supportedNetworks.filter(
                symbol =>
                    walletSettings.enabledNetworks.includes(symbol) ||
                    demoNetworkSymbols.has(symbol),
            ),
        },
        devices: [device],
        accounts: accounts.map(({ account }) => account),
        txs: accounts.flatMap(({ transactions }) =>
            transactions.map((tx, order) => ({ order, tx })),
        ),
        historicRates: [
            { key: DEMO_WALLET_STATIC_SESSION_ID, value: createDemoWalletHistoricRates(accounts) },
        ],
        phishing: accounts.map(({ account, transactions }) => ({
            key: account.key,
            value: transactions.filter(isFlaggedForMovingNothing).map(({ txid }) => txid),
        })),
    };
};
