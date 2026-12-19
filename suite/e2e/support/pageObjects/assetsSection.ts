import { Locator, Page } from '@playwright/test';
import { uniqBy } from 'lodash';

import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { step } from '../common';
import { getNetworkRowId } from './settings/coinsTab';
import { expect } from '../testExtends/customMatchers';

export class AssetsSection {
    readonly section: Locator;
    readonly tableIcon: Locator;
    readonly gridIcon: Locator;
    readonly buyAssetButton = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@dashboard/asset/${symbol}/buy-button`);
    readonly enableMoreCoins: Locator;
    readonly activateAssetsModalSaveButton: Locator;
    readonly activateAssetsModalNoteGotItButton: Locator;
    readonly activateAssetsModalNetworkButton = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@settings/wallet/network/${getNetworkRowId(symbol)}`);
    readonly assetName = (symbol: NetworkSymbol) =>
        this.page
            .getByTestId(`@dashboard/asset-item/${symbol}`)
            .getByTestId('@dashboard/asset/name');
    readonly assetFiatAmount = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@dashboard/asset/${symbol}/fiat-amount`);
    readonly bottomInfo: Locator;
    readonly assetExchangeRate: Locator;
    readonly assetWeekChange: Locator;

    constructor(private readonly page: Page) {
        this.section = page.getByTestId('@dashboard/assets');
        this.tableIcon = this.page.getByTestId('@dashboard/assets/table-icon');
        this.gridIcon = this.page.getByTestId('@dashboard/assets/grid-icon');
        this.enableMoreCoins = this.page.getByTestId('@dashboard/assets/enable-more-coins');
        this.activateAssetsModalSaveButton = this.page.getByTestId('@modal/activate-assets/save');
        this.activateAssetsModalNoteGotItButton = this.page.getByTestId(
            '@modal/activate-assets/got-it',
        );
        this.bottomInfo = this.page.getByTestId('@dashboard/asset/bottom-info');
        this.assetExchangeRate = this.page.getByTestId('@dashboard/asset/exchange-rate');
        this.assetWeekChange = this.page.getByTestId('@dashboard/asset/week-change');
    }

    @step()
    async enableNetworkViaActivateAssetsModal(symbol: NetworkSymbol | NetworkSymbol[]) {
        const symbols = Array.isArray(symbol) ? symbol : [symbol];

        for (const networkSymbol of uniqBy(symbols, getNetworkRowId)) {
            await this.activateAssetsModalNetworkButton(networkSymbol).click();
        }

        await this.activateAssetsModalSaveButton.click();
    }

    @step()
    async verifyAssetContents() {
        await expect(this.assetName(asNetworkSymbol('btc'))).toHaveText('Bitcoin');
        await expect(this.assetName(asNetworkSymbol('eth'))).toHaveText('Ethereum');
        await expect(this.assetFiatAmount(asNetworkSymbol('btc'))).toHaveText('$0.00');
        await expect(this.assetFiatAmount(asNetworkSymbol('eth'))).toContainText('$0.00');
    }
}
