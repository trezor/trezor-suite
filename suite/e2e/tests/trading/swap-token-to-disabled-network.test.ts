import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';

const solSymbol = asNetworkSymbol('sol');

const sendAmount = '28';
const accountLabel = 'Stellar #1';

test.describe(
    'Trading - Swap token to disabled network asset',
    {
        tag: ['@T3W1', '@T3T1'],
    },
    () => {
        test.use({
            deviceSetup: { mnemonic: 'mnemonic_secret', passphrase_protection: true },
        });

        test.beforeEach(async ({ onboardingPage, dashboardPage, walletPage, settingsPage }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({ enableNetworks: [solSymbol] });
            await dashboardPage.openDeviceSwitcher();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: solSymbol, atIndex: 3 });
        });

        test(
            'Show provider info for disabled network asset XLM and enable it',
            { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
            async ({ tradingPage }) => {
                await test.step('Fill in a Swap form with Stellar buy asset', async () => {
                    await tradingPage.fillSwapForm({
                        amount: sendAmount,
                        sellAsset: {
                            networkSymbol: solSymbol,
                            tokenSymbol: 'USDT',
                            accountIndex: 3,
                        },
                        buyAsset: {
                            searchFilter: 'XLM',
                            networkFilter: 'xlm',
                            assetCryptoId: getCryptoId(asNetworkSymbol('xlm')),
                        },
                    });
                });

                await test.step('Verify provider info is visible in quotes', async () => {
                    await expect(tradingPage.quotes.selectedProvider).toBeVisible();
                });

                await test.step('Enable the Stellar network from the receive account picker', async () => {
                    await tradingPage.receiveAccount.activateNetworkForReceiveAccount({
                        symbol: asNetworkSymbol('xlm'),
                    });
                    await expect(tradingPage.receiveAccount.selectedReceiveAccount).toContainText(
                        accountLabel,
                    );
                });
            },
        );
    },
);
