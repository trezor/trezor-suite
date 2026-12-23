import { events } from '@suite/analytics';
import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');

test.describe('Account types suite', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'town grace cat forest dress dust trick practice hair survey pupil regular',
        },
    });

    test.beforeEach(async ({ onboardingPage }) => {
        await onboardingPage.completeOnboarding();
    });

    test(
        'Add account types btc-like',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that a user can add different account types for BTC-like coins.',
                category: TestCategory.Accounts,
                priority: TestPriority.Critical,
                stream: TestStream.Wallet,
            }),
        },
        async ({ dashboardPage, settingsPage, walletPage }) => {
            const accountTypes: { coin: NetworkSymbol; accounts: { type: string }[] }[] = [
                {
                    coin: asNetworkSymbol('btc'),
                    accounts: [
                        { type: 'normal' },
                        { type: 'taproot' },
                        { type: 'segwit' },
                        { type: 'legacy' },
                    ],
                },
                {
                    coin: asNetworkSymbol('ltc'),
                    accounts: [{ type: 'normal' }, { type: 'segwit' }, { type: 'legacy' }],
                },
            ];

            await settingsPage.changeNetworks({
                enableNetworks: accountTypes.map(account => account.coin),
            });
            await dashboardPage.navigateTo();

            // The account menu is virtualized, so only rows inside the rendered window are
            // counted. Filtering to the coin under test keeps every one of its rows rendered.
            for (const { coin, accounts } of accountTypes) {
                await walletPage.toggleWalletFilter(coin);

                for (const { type } of accounts) {
                    await test.step(`Add and verify ${type} account for ${coin}`, async () => {
                        const rows = walletPage.accountRowsByType(coin, type);
                        const numberOfAccountsBefore = await rows.count();

                        await walletPage.openAddAccountModal();
                        await expect(walletPage.addAccountNetworkSearchInput).toBeVisible();
                        await walletPage.addAccountNetworkSearchInput.fill(coin);
                        await expect(walletPage.addAccountNetworkButton(ethSymbol)).toBeHidden();
                        await walletPage.addAccountNetworkButton(coin).click();
                        await walletPage.addAccountTypeSelectInput.click();
                        await walletPage.addAccountTypeSelectOption(type).click();
                        await walletPage.addAccountConfirmButton.click();
                        await walletPage.closeAddAccountModal();

                        await expect(rows).toHaveCount(numberOfAccountsBefore + 1);
                    });
                }

                await walletPage.toggleWalletFilter(coin);
            }
        },
    );

    const runNonBtcCoinsTest = async (
        coins: { symbol: NetworkSymbol; path: string }[],
        {
            page,
            dashboardPage,
            settingsPage,
            walletPage,
            analytics,
        }: Pick<
            Parameters<Parameters<typeof test>[2]>[0],
            'page' | 'dashboardPage' | 'settingsPage' | 'walletPage' | 'analytics'
        >,
    ) => {
        const symbolsToEnable = [...new Set([ethSymbol, ...coins.map(c => c.symbol)])];
        await settingsPage.changeNetworks({ enableNetworks: symbolsToEnable });

        await dashboardPage.dashboardMenuButton.click();
        await walletPage.openAccount({ symbol: ethSymbol, type: 'normal', atIndex: 0 });

        await analytics.interceptAnalytics();
        const newAccounts = analytics.trackEvents(events.accountsNewAccountEvent.name);

        for (const coin of coins) {
            await test.step(`Add and verify ${coin.symbol} account`, async () => {
                await walletPage.toggleWalletFilter(coin.symbol);
                const rows = walletPage.accountRowsByType(coin.symbol, 'normal');
                const numberOfAccountsBefore = await rows.count();

                await walletPage.openAddAccountModal();
                await expect(walletPage.addAccountNetworkSearchInput).toBeVisible();
                await walletPage.addAccountNetworkSearchInput.fill(coin.symbol);
                await expect(
                    walletPage.addAccountNetworkButton(asNetworkSymbol('btc')),
                ).toBeHidden();
                await walletPage.addAccountNetworkButton(coin.symbol).click();
                await walletPage.closeAddAccountModal();

                // EVM discovery adds the row during progress and reports the event after completion.
                await page.discoveryShouldFinish();
                await expect(rows).toHaveCount(numberOfAccountsBefore + 1);
                await newAccounts.expectNext({
                    symbol: coin.symbol,
                    path: coin.path,
                    type: 'normal',
                });
                await walletPage.toggleWalletFilter(coin.symbol);
            });
        }
    };

    test(
        'Add one EVM address for Ethereum and Base',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can add different account types for non-BTC coins.',
                category: TestCategory.Accounts,
                priority: TestPriority.High,
                stream: TestStream.Wallet,
            }),
        },
        async ({ page, dashboardPage, settingsPage, walletPage, analytics }) => {
            await runNonBtcCoinsTest([{ symbol: ethSymbol, path: `m/44'/60'/0'/0/1` }], {
                page,
                dashboardPage,
                settingsPage,
                walletPage,
                analytics,
            });

            await walletPage.toggleWalletFilter(asNetworkSymbol('base'));
            await expect(walletPage.accountButton({ symbol: ethSymbol, atIndex: 1 })).toBeVisible();
            await expect(
                walletPage.accountRowsByType(asNetworkSymbol('base'), 'normal'),
            ).toHaveCount(0);
        },
    );

    test(
        'Add account types ada',
        {
            tag: ['@optional'],
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can add different account types for non-BTC coins.',
                category: TestCategory.Accounts,
                priority: TestPriority.Medium,
                stream: TestStream.Wallet,
            }),
        },
        async ({ page, dashboardPage, settingsPage, walletPage, analytics }) => {
            await runNonBtcCoinsTest(
                [{ symbol: asNetworkSymbol('ada'), path: `m/1852'/1815'/1'` }],
                {
                    page,
                    dashboardPage,
                    settingsPage,
                    walletPage,
                    analytics,
                },
            );
        },
    );
});
