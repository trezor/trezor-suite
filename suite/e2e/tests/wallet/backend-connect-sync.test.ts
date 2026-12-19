import { mnemonicToAccount } from 'viem/accounts';

import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import ETH_BASE_TX from '../../fixtures/staking/eth-base-tx.json';
import { expect, test } from '../../support/fixtures';
import { ETH_MOCKED_ACCOUNT } from '../../support/mocks/eth-endpoints';
import { createTestAnnotation } from '../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');
const dogeSymbol = asNetworkSymbol('doge');

// The wallet that owns ETH_MOCKED_ACCOUNT, the only account with history in the eth Blockbook mock.
const ETH_MNEMONIC = 'access juice claim special truth ugly swarm rabbit hair man error bar';
const STANDARD_WALLET_ADDRESS = ETH_MOCKED_ACCOUNT.address;
const HIDDEN_WALLET_PASSPHRASE = 'connect-sync';
const HIDDEN_WALLET_ADDRESS = mnemonicToAccount(ETH_MNEMONIC, {
    passphrase: HIDDEN_WALLET_PASSPHRASE,
}).address;

const INCOMING_TX = {
    ...ETH_BASE_TX,
    txid: '0x5ad0b7e6b13d1c0f3a9b1d1e8f0f6d2c4b7a9e3f1c2d4e6f8a0b1c3d5e7f9a1b',
    vin: [{ n: 0, addresses: ['0xAFA848357154a6a624686b348303EF9a13F63264'], isAddress: true }],
    vout: [
        {
            value: '500000000000000000',
            n: 0,
            addresses: [STANDARD_WALLET_ADDRESS],
            isAddress: true,
            isOwn: true,
        },
    ],
    blockHeight: 22881953,
    confirmations: 1,
    blockTime: 1752167345,
    value: '500000000000000000',
    fees: '21000000000000',
    ethereumSpecific: {
        status: 1,
        nonce: 7,
        gasLimit: 21000,
        gasUsed: 21000,
        gasPrice: '1000000000',
        data: '0x',
    },
};

const ACCOUNT_WITH_INCOMING_TX = {
    balance: '1234500000000000000000',
    txs: 2,
    nonTokenTxs: 2,
    transactions: [INCOMING_TX, ETH_BASE_TX],
};

// Each EVM network keeps a default backend connection plus one per wallet, and each of them
// connects on start: the default one and the standard wallet's one.
const ETH_CONNECTIONS_OF_ONE_WALLET = 2;

test.describe('Account sync on EVM backend connect', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic: ETH_MNEMONIC } });

    test.beforeEach(async ({ onboardingPage, settingsPage, blockbookMock, device, walletPage }) => {
        await blockbookMock.start('eth');
        await onboardingPage.completeOnboarding();
        await onboardingPage.waitForFirstDiscovery();
        await settingsPage.changeNetworks({
            enableNetworks: [
                { symbol: ethSymbol, backend: { type: 'blockbook', url: blockbookMock.url } },
            ],
        });
        // The wallet stays remembered, so Suite starts with it and without the device.
        await device.powerOff();
        await expect(walletPage.deviceDisconnectedStatus).toBeVisible();
    });

    test(
        'Remembered EVM wallet loads a transaction received while Suite was closed once on start',
        {
            annotation: createTestAnnotation({
                testCase:
                    'On start, the default ETH connection syncs no account and the wallet connection syncs its account once, so a new transaction is fetched once.',
                stream: TestStream.Wallet,
            }),
        },
        async ({ page, walletPage, blockbookMock, accountSync }) => {
            await test.step('Receive a transaction while Suite is closed', () => {
                blockbookMock.updateAccountState(ACCOUNT_WITH_INCOMING_TX);
            });

            await test.step('Start Suite with the remembered wallet', async () => {
                await accountSync.startCounting();
                blockbookMock.clearAccountInfoRequests();
                await page.reload();
                await accountSync.waitForFinishedSyncs(ethSymbol, ETH_CONNECTIONS_OF_ONE_WALLET);
            });

            await test.step('Each account and the new transaction were fetched once', () => {
                expect.soft(blockbookMock.countAccountSyncRequests()).toEqual({
                    [STANDARD_WALLET_ADDRESS]: 1,
                });
                expect.soft(blockbookMock.countTransactionHistoryRequests()).toEqual({
                    [STANDARD_WALLET_ADDRESS]: 1,
                });
            });

            await test.step('The account shows the new transaction', async () => {
                await walletPage.openAccount({ symbol: ethSymbol });
                await walletPage.filterEvmNetwork(ethSymbol);
                await expect(walletPage.accountAssetBalance(ethSymbol)).toHaveText('1,234.50 ETH');
                await expect(walletPage.transactionItem).toHaveCount(2);
            });
        },
    );

    test(
        'Remembered EVM wallet loads a transaction once when its lost backend connection comes back',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Both ETH connections reconnect after the backend drops them, and together they sync the account once.',
                stream: TestStream.Wallet,
            }),
        },
        async ({ page, walletPage, blockbookMock, accountSync }) => {
            await test.step('Start Suite with the remembered wallet', async () => {
                await accountSync.startCounting();
                await page.reload();
                await accountSync.waitForFinishedSyncs(ethSymbol, ETH_CONNECTIONS_OF_ONE_WALLET);
            });

            await test.step('Receive a transaction while the backend connection is lost', async () => {
                blockbookMock.updateAccountState(ACCOUNT_WITH_INCOMING_TX);
                blockbookMock.clearAccountInfoRequests();
                blockbookMock.dropConnections();
                await accountSync.waitForFinishedSyncs(
                    ethSymbol,
                    2 * ETH_CONNECTIONS_OF_ONE_WALLET,
                );
            });

            await test.step('The account and the new transaction were fetched once', () => {
                expect.soft(blockbookMock.countAccountSyncRequests()).toEqual({
                    [STANDARD_WALLET_ADDRESS]: 1,
                });
                expect.soft(blockbookMock.countTransactionHistoryRequests()).toEqual({
                    [STANDARD_WALLET_ADDRESS]: 1,
                });
            });

            await test.step('The account shows the new transaction', async () => {
                await walletPage.openAccount({ symbol: ethSymbol });
                await walletPage.filterEvmNetwork(ethSymbol);
                await expect(walletPage.accountAssetBalance(ethSymbol)).toHaveText('1,234.50 ETH');
                await expect(walletPage.transactionItem).toHaveCount(2);
            });
        },
    );

    test(
        'Remembered EVM wallet loads a transaction once when a new block arrives',
        {
            annotation: createTestAnnotation({
                testCase:
                    'A new block on a custom ETH backend still syncs every account of the network once.',
                stream: TestStream.Wallet,
            }),
        },
        async ({ page, walletPage, blockbookMock, accountSync }) => {
            await test.step('Start Suite with the remembered wallet', async () => {
                await accountSync.startCounting();
                await page.reload();
                await accountSync.waitForFinishedSyncs(ethSymbol, ETH_CONNECTIONS_OF_ONE_WALLET);
            });

            await test.step('Receive a transaction in a new block', async () => {
                blockbookMock.updateAccountState(ACCOUNT_WITH_INCOMING_TX);
                blockbookMock.clearAccountInfoRequests();
                await blockbookMock.sendNewBlockNotification({
                    height: INCOMING_TX.blockHeight + 1,
                    hash: '0x7c3e1f5a9b2d4c6e8f0a1b3c5d7e9f1a2b4c6d8e0f1a3b5c7d9e1f2a4b6c8d0e',
                });
                await accountSync.waitForFinishedSyncs(
                    ethSymbol,
                    ETH_CONNECTIONS_OF_ONE_WALLET + 1,
                );
            });

            await test.step('The account and the new transaction were fetched once', () => {
                expect.soft(blockbookMock.countAccountSyncRequests()).toEqual({
                    [STANDARD_WALLET_ADDRESS]: 1,
                });
                expect.soft(blockbookMock.countTransactionHistoryRequests()).toEqual({
                    [STANDARD_WALLET_ADDRESS]: 1,
                });
            });

            await test.step('The account shows the new transaction', async () => {
                await walletPage.openAccount({ symbol: ethSymbol });
                await walletPage.filterEvmNetwork(ethSymbol);
                await expect(walletPage.accountAssetBalance(ethSymbol)).toHaveText('1,234.50 ETH');
                await expect(walletPage.transactionItem).toHaveCount(2);
            });
        },
    );
});

test.describe(
    'Account sync on EVM backend connect with two wallets',
    { tag: ['@T3W1', '@T3T1'] },
    () => {
        test.use({ deviceSetup: { mnemonic: ETH_MNEMONIC, passphrase_protection: true } });

        test.beforeEach(
            async ({
                onboardingPage,
                settingsPage,
                dashboardPage,
                blockbookMock,
                device,
                walletPage,
            }) => {
                await blockbookMock.start('eth');
                await onboardingPage.completeOnboarding();
                await onboardingPage.waitForFirstDiscovery();
                await settingsPage.changeNetworks({
                    enableNetworks: [
                        {
                            symbol: ethSymbol,
                            backend: { type: 'blockbook', url: blockbookMock.url },
                        },
                    ],
                });
                await dashboardPage.openDeviceSwitcher();
                await dashboardPage.addUnusedHiddenWallet(HIDDEN_WALLET_PASSPHRASE);
                await device.powerOff();
                await expect(walletPage.deviceDisconnectedStatus).toBeVisible();
            },
        );

        test(
            'Each remembered EVM wallet syncs only its own accounts when its backend connects on start',
            {
                annotation: createTestAnnotation({
                    testCase:
                        'On start, the default ETH connection and the connection of each wallet connect, and every account is synced once, by its own wallet connection.',
                    stream: TestStream.Wallet,
                }),
            },
            async ({ page, walletPage, blockbookMock, accountSync }) => {
                await test.step('Start Suite with both wallets remembered', async () => {
                    await accountSync.startCounting();
                    blockbookMock.clearAccountInfoRequests();
                    await page.reload();
                    // The default connection and one connection per wallet.
                    await accountSync.waitForFinishedSyncs(ethSymbol, 3);
                });

                await test.step('The account of each wallet was synced once', () => {
                    expect.soft(blockbookMock.countAccountSyncRequests()).toEqual({
                        [STANDARD_WALLET_ADDRESS]: 1,
                        [HIDDEN_WALLET_ADDRESS]: 1,
                    });
                });

                await test.step('The hidden wallet account has no assets', async () => {
                    await walletPage.openAccount({ symbol: ethSymbol });
                    await walletPage.expectEmptyAccount(ethSymbol);
                });
            },
        );
    },
);

test.describe('Account sync on non-EVM backend connect', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic:
                'fantasy auto fancy access ring spring patrol expect common tape talent annual',
        },
    });

    test(
        'Remembered wallet syncs each account of a network without wallet connections once on start',
        {
            annotation: createTestAnnotation({
                testCase:
                    'DOGE has one backend connection, and its connect on start syncs every account once.',
                stream: TestStream.Wallet,
            }),
        },
        async ({
            page,
            onboardingPage,
            settingsPage,
            walletPage,
            blockbookMock,
            device,
            accountSync,
        }) => {
            await test.step('Discover DOGE accounts and disconnect the device', async () => {
                await blockbookMock.start('doge');
                await onboardingPage.completeOnboarding();
                await onboardingPage.waitForFirstDiscovery();
                await settingsPage.changeNetworks({
                    enableNetworks: [
                        {
                            symbol: dogeSymbol,
                            backend: { type: 'blockbook', url: blockbookMock.url },
                        },
                    ],
                });
                await device.powerOff();
                await expect(walletPage.deviceDisconnectedStatus).toBeVisible();
            });

            await test.step('Start Suite with the remembered wallet', async () => {
                await accountSync.startCounting();
                blockbookMock.clearAccountInfoRequests();
                await page.reload();
                await accountSync.waitForFinishedSyncs(dogeSymbol, 1);
            });

            await test.step('Each account was synced once', () => {
                const syncRequests = blockbookMock.countAccountSyncRequests();
                const syncedOnce = Object.fromEntries(
                    Object.keys(syncRequests).map(descriptor => [descriptor, 1]),
                );

                expect.soft(Object.keys(syncRequests)).not.toHaveLength(0);
                expect.soft(syncRequests).toEqual(syncedOnce);
            });

            await test.step('The account shows its balance', async () => {
                await walletPage.openAccount({ symbol: dogeSymbol });
                await expect(walletPage.balanceOfAccount({ symbol: dogeSymbol })).toBeVisible();
            });
        },
    );
});
