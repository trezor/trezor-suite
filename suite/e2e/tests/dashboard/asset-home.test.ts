import { ASSET_TABLE_ROW_LIMIT } from '@suite-common/assets';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import dump from '../../fixtures/remembered-wallet-db-lite.json';
import { expect, test } from '../../support/fixtures';
import type { IndexedDbDump } from '../../support/indexedDb';
import { createTestAnnotation } from '../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');
const baseSymbol = asNetworkSymbol('base');
const ethSymbol = asNetworkSymbol('eth');
const arbSymbol = asNetworkSymbol('arb');
const solSymbol = asNetworkSymbol('sol');
const hiddenTokenContract = '0xBC9D0B7a56185aa2da3077885F1F429dFF7E639A';
const smallBalanceTokenContract = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const usdcContract = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';

test.use({ startEmulator: false, setupEmulator: false });

test.describe('Asset home', { tag: ['@noDevice'] }, () => {
    test(
        'User can explore assets and hidden tokens in a view-only wallet',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ indexedDb, walletPage, dashboardPage, homeAssetsSection }) => {
            await test.step('Load the view-only wallet and open asset home', async () => {
                await indexedDb.waitForInit();
                await indexedDb.seedFromDump(dump as IndexedDbDump);
                await expect(walletPage.deviceDisconnectedStatus).toBeVisible({ timeout: 20_000 });
                await homeAssetsSection.enableAssetHome();
                await dashboardPage.dashboardMenuButton.click();
            });

            await test.step('Expand and collapse the asset table', async () => {
                await expect(homeAssetsSection.expandButton).toHaveTranslation('TR_SHOW_MORE');
                await expect(homeAssetsSection.assetRows).toHaveCount(ASSET_TABLE_ROW_LIMIT);
                await homeAssetsSection.expandButton.click();
                await expect(homeAssetsSection.expandButton).toHaveTranslation('TR_SHOW_LESS');
                await expect
                    .poll(() => homeAssetsSection.assetRows.count())
                    .toBeGreaterThan(ASSET_TABLE_ROW_LIMIT);
                await homeAssetsSection.expandButton.click();
                await expect(homeAssetsSection.expandButton).toHaveTranslation('TR_SHOW_MORE');
                await expect(homeAssetsSection.assetRows).toHaveCount(ASSET_TABLE_ROW_LIMIT);
                await homeAssetsSection.expandButton.click();
                await expect(homeAssetsSection.expandButton).toHaveTranslation('TR_SHOW_LESS');
                await expect
                    .poll(() => homeAssetsSection.assetRows.count())
                    .toBeGreaterThan(ASSET_TABLE_ROW_LIMIT);
            });

            await test.step('Check the asset home overview', async () => {
                await expect(dashboardPage.assetHome).toBeVisible();
                await expect(homeAssetsSection.totalBalance).toHaveText(/^\$\s*\d[\d,]*\.\d{2}$/);
                await expect(homeAssetsSection.bannerTitle).toHaveTranslation(
                    'TR_HOME_ASSET_BANNER_TITLE',
                );
                await expect(homeAssetsSection.bannerDescription).toHaveTranslation(
                    'TR_HOME_ASSET_BANNER_TEXT',
                );
                await expect(dashboardPage.assetHomeTable).toBeVisible();
                await expect(dashboardPage.assetHomeRow(btcSymbol)).toBeVisible();
                await expect(dashboardPage.assetHomeRow(arbSymbol)).toBeHidden();
                await expect(homeAssetsSection.feedbackHeading).toHaveTranslation(
                    'TR_HOME_ASSET_FEEDBACK_TITLE',
                );
            });

            await test.step('Hide small balances and restore them', async () => {
                const smallBalanceToken = homeAssetsSection.assetToken(
                    baseSymbol,
                    smallBalanceTokenContract,
                );
                const higherBalanceToken = homeAssetsSection.assetToken(ethSymbol, usdcContract);
                await expect(smallBalanceToken).toBeVisible();
                await expect(higherBalanceToken).toBeVisible();

                await homeAssetsSection.groupingButton.click();
                await expect(homeAssetsSection.smallBalancesSwitch).toBeChecked();
                await homeAssetsSection.smallBalancesToggle.click();
                await expect(homeAssetsSection.smallBalancesSwitch).not.toBeChecked();
                await expect(smallBalanceToken).toBeHidden();
                await expect(higherBalanceToken).toBeVisible();
                await expect(dashboardPage.assetHomeRow(btcSymbol)).toBeVisible();
                await expect(dashboardPage.assetHomeRow(arbSymbol)).toBeHidden();

                await homeAssetsSection.smallBalancesToggle.click();
                await expect(homeAssetsSection.smallBalancesSwitch).toBeChecked();
                await expect(smallBalanceToken).toBeVisible();
                await expect(higherBalanceToken).toBeVisible();
                await expect(dashboardPage.assetHomeRow(arbSymbol)).toBeHidden();
            });

            await test.step('Group assets by network', async () => {
                await homeAssetsSection.groupByNetworks.click();
                await expect(homeAssetsSection.networkGroup(btcSymbol)).toBeVisible();
                await expect(homeAssetsSection.networkGroup(baseSymbol)).toBeVisible();
                await expect(homeAssetsSection.networkGroup(arbSymbol)).toBeHidden();
                await expect
                    .poll(() => homeAssetsSection.networkAssetNames(ethSymbol).allInnerTexts())
                    .toEqual(expect.arrayContaining(['Ethereum', 'USD Coin', 'Tether USD']));
                await expect
                    .poll(() => homeAssetsSection.networkAssetNames(solSymbol).allInnerTexts())
                    .toEqual(expect.arrayContaining(['Solana', 'Tether']));
            });

            await test.step('View unrecognized tokens', async () => {
                await homeAssetsSection.groupingButton.click();
                await homeAssetsSection.hiddenTokensButton.click();
                await expect(homeAssetsSection.unrecognizedTokens).toBeVisible();
                await expect(
                    homeAssetsSection.hiddenToken(baseSymbol, hiddenTokenContract),
                ).toBeVisible();
            });

            await test.step('Return to the asset home overview', async () => {
                await homeAssetsSection.backButton.click();
                if (await homeAssetsSection.expandButton.isVisible()) {
                    await homeAssetsSection.expandButton.click();
                }
                await expect(dashboardPage.assetHome).toBeVisible();
                await expect(dashboardPage.assetHomeTable).toBeVisible();
                await expect(homeAssetsSection.networkGroup(btcSymbol)).toBeVisible();
            });
        },
    );
});
