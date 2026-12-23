import { Locator, Page } from '@playwright/test';

import { type ServerType, getNetworkOptional } from '@suite-common/wallet-config';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

export const getNetworkRowId = (symbol: NetworkSymbol): NetworkSymbol | 'evm' => {
    const network = getNetworkOptional(symbol);

    return network?.networkType === 'ethereum' &&
        !network.testnet &&
        network.bip43Path === "m/44'/60'/0'/0/i"
        ? 'evm'
        : symbol;
};

export class CoinsTab {
    readonly networkButton = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@settings/wallet/network/${getNetworkRowId(symbol)}`);
    readonly networkAddButton = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@settings/wallet/network/${getNetworkRowId(symbol)}/add-button`);
    readonly networkSwitch = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@settings/wallet/network/${getNetworkRowId(symbol)}/switch`);
    readonly networkSwitchInput = (symbol: NetworkSymbol) =>
        this.networkSwitch(symbol).getByRole('switch');
    readonly networkBackendStatus = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@settings/wallet/network/${symbol}/backend-status`);
    readonly networkSymbolAdvanceSettingsButton = (symbol: NetworkSymbol | 'evm') =>
        this.page.getByTestId(`@settings/wallet/network/${symbol}/advance`);
    readonly coinBackendSelector: Locator;
    readonly coinBackendSelectorOption = (backend: ServerType) =>
        this.page.getByTestId(`@settings/advance/select-type/option/${backend}`);
    readonly coinAddressInput: Locator;
    readonly coinAdvanceSettingSaveButton: Locator;
    readonly modal: Locator;
    readonly activateCoinsButton: Locator;

    constructor(private readonly page: Page) {
        this.coinBackendSelector = this.page.getByTestId('@settings/advance/select-type/input');
        this.coinAddressInput = this.page.getByTestId('@settings/advance/url');
        this.coinAdvanceSettingSaveButton = this.page.getByTestId('@settings/advance/button/save');
        this.modal = this.page.modal;
        this.activateCoinsButton = this.page.getByTestId('@settings-coins/discovery-button');
    }

    @step()
    async openNetworkAdvanceSettings(symbol: NetworkSymbol, { autoEnable = true } = {}) {
        if (autoEnable && !(await this.isNetworkEnabled(symbol))) {
            await this.enableNetwork(symbol);
        }
        await this.networkButton(symbol).hover();
        if (getNetworkRowId(symbol) === 'evm') {
            await this.networkSymbolAdvanceSettingsButton('evm').click();
        }
        await this.networkSymbolAdvanceSettingsButton(symbol).click();
        await expect(this.modal).toBeVisible();
    }

    @step()
    async isNetworkEnabled(symbol: NetworkSymbol) {
        return (await this.networkSwitchInput(symbol).getAttribute('aria-checked')) === 'true';
    }

    @step()
    async expectNetworkEnabled(symbol: NetworkSymbol) {
        await expect(this.networkSwitchInput(symbol)).toHaveAttribute('aria-checked', 'true');
    }

    @step()
    async expectNetworkDisabled(symbol: NetworkSymbol) {
        await expect(this.networkSwitchInput(symbol)).toHaveAttribute('aria-checked', 'false');
    }

    private async expectBackendIndicator(symbol: NetworkSymbol, isVisible: boolean) {
        const isGrouped = getNetworkRowId(symbol) === 'evm';
        if (isGrouped) {
            await this.networkSymbolAdvanceSettingsButton('evm').click();
            await expect(this.networkSymbolAdvanceSettingsButton(symbol)).toBeVisible();
        }

        await expect(this.networkBackendStatus(symbol)).toBeVisible({ visible: isVisible });

        if (isGrouped) {
            await this.page.keyboard.press('Escape');
            await expect(this.networkSymbolAdvanceSettingsButton(symbol)).toBeHidden();
        }
    }

    @step()
    async expectCustomBackendIndicator(symbol: NetworkSymbol) {
        await this.expectBackendIndicator(symbol, true);
    }

    @step()
    async expectNoCustomBackendIndicator(symbol: NetworkSymbol) {
        await this.expectBackendIndicator(symbol, false);
    }

    @step()
    async enableNetwork(symbol: NetworkSymbol) {
        const networkSwitch = this.networkSwitch(symbol);
        if (!(await this.isNetworkEnabled(symbol))) {
            await networkSwitch.click();
        }
        await this.expectNetworkEnabled(symbol);
    }

    @step()
    async disableNetwork(symbol: NetworkSymbol) {
        const networkSwitch = this.networkSwitch(symbol);
        if (await this.isNetworkEnabled(symbol)) {
            await networkSwitch.click();
        }
        await this.expectNetworkDisabled(symbol);
    }

    @step()
    async changeBackend(backend: ServerType, backendUrl: string) {
        await this.coinBackendSelector.click();
        await this.coinBackendSelectorOption(backend).click();
        await this.coinAddressInput.fill(backendUrl);
        await this.coinAdvanceSettingSaveButton.click();
    }

    @step()
    async revertToDefaultBackend() {
        await this.coinBackendSelector.click();
        await this.coinBackendSelectorOption('default').click();
        await this.coinAdvanceSettingSaveButton.click();
    }
}
