import { Locator, Page, expect } from '@playwright/test';

import type { NetworkSymbol } from '@trezor/network-module-types';

import { step } from '../../common';
import { DevicePrompt } from '../devicePrompt';

type ReceiveAccountParams = {
    symbol: NetworkSymbol;
    type?: 'normal' | 'legacy' | 'segwit' | 'ledger';
    atIndex?: number;
};

type SelectReceiveAccountParams = ReceiveAccountParams & { atIndex: number };

export class TradingReceiveAccount {
    readonly receiveAddressPicker: Locator;
    readonly selectedReceiveAccount: Locator;

    readonly receiveAccountModal: Locator;
    readonly receiveAccountModalSuiteOption = ({
        symbol,
        type = 'normal',
        atIndex = 0,
    }: ReceiveAccountParams): Locator =>
        this.page.getByTestId(
            `@trading/receive-account-modal/option/suite/${type}/${symbol}/${atIndex}`,
        );
    readonly receiveAccountModalAddAccountButton: Locator;
    readonly receiveAccountModalActivateNetworkButton: Locator;
    readonly receiveAccountModalUseExternalAccountButton: Locator;
    readonly receiveAccountModalCloseButton: Locator;

    readonly receiveAddressModal: Locator;
    readonly receiveAddressModalConfirmButton: Locator;
    readonly receiveAddressInput: Locator;

    readonly extraFieldSwitch: Locator;
    readonly extraFieldSwitchInput: Locator;
    readonly extraFieldInput: Locator;

    readonly bitcoinReceiveAddressModal: Locator;
    readonly bitcoinReceiveAddressModalOption: Locator;

    constructor(
        private readonly page: Page,
        private readonly devicePrompt: DevicePrompt,
    ) {
        // receive account & receive address
        this.receiveAddressPicker = this.page.getByTestId('@trading/receive-address-picker');
        this.selectedReceiveAccount = this.page.getByTestId('@trading/selected-receive-account');

        this.receiveAccountModal = this.page.getByTestId('@trading/receive-account-modal');
        this.receiveAccountModalAddAccountButton = this.page.getByTestId(
            '@trading/receive-account-modal/add-account',
        );
        this.receiveAccountModalActivateNetworkButton = this.page.getByTestId(
            '@trading/receive-account-modal/activate-network',
        );
        this.receiveAccountModalUseExternalAccountButton = this.page.getByTestId(
            '@trading/receive-account-modal/use-external-account',
        );

        this.receiveAccountModalCloseButton =
            this.receiveAccountModal.getByTestId('@modal/close-button');

        this.receiveAddressModal = this.page.getByTestId('@trading/receive-address-modal');
        this.receiveAddressModalConfirmButton = this.page.getByTestId(
            '@trading/receive-address-modal/confirm-button',
        );
        this.receiveAddressInput = this.page.getByTestId('@trading/receive-address-input');

        this.extraFieldSwitch = this.page.getByTestId('@trading/extra-field-switch');
        this.extraFieldSwitchInput = this.extraFieldSwitch.getByRole('switch');
        this.extraFieldInput = this.page.getByTestId('@trading/extra-field-input');

        this.bitcoinReceiveAddressModal = this.page.getByTestId(
            '@trading/bitcoin-receive-address-modal',
        );
        this.bitcoinReceiveAddressModalOption = this.page.getByTestId(
            '@trading/bitcoin-receive-address-modal/option',
        );
    }

    @step()
    async selectSuiteReceiveAccount(params: SelectReceiveAccountParams) {
        await this.receiveAddressPicker.click();
        await expect(this.receiveAccountModal).toBeVisible();

        const selectedOption = this.receiveAccountModalSuiteOption(params);
        // Capture the option's account name (not the balance/address)
        const selectedOptionName = selectedOption.getByTestId(
            '@trading/receive-account-modal/option/suite/name',
        );
        await expect(selectedOptionName).not.toBeEmpty();
        const selectedAccountName = await selectedOptionName.innerText();
        await selectedOption.click();

        if (params.symbol === 'btc') {
            await expect(this.bitcoinReceiveAddressModal).toBeVisible();
            await this.bitcoinReceiveAddressModalOption.nth(0).click();
            await expect(this.bitcoinReceiveAddressModal).toBeHidden();
        }

        await expect(this.receiveAccountModal).toBeHidden();

        // Verify the picker now reflects the account we just selected
        await expect(this.selectedReceiveAccount).not.toBeEmpty();
        await expect(this.selectedReceiveAccount).toContainText(selectedAccountName);
    }

    @step()
    async selectNonSuiteReceiveAccount(receiveAddress: string, extraField?: string) {
        await this.receiveAddressPicker.click();
        await expect(this.receiveAccountModal).toBeVisible();

        await this.receiveAccountModalUseExternalAccountButton.click();
        await this.receiveAddressInput.fill(receiveAddress);

        if (extraField) {
            await expect(this.extraFieldSwitchInput).not.toBeChecked();
            await this.extraFieldSwitch.click();
            await expect(this.extraFieldSwitchInput).toBeChecked();
            await this.extraFieldInput.fill(extraField);
        }

        await this.receiveAddressModalConfirmButton.click();
    }

    @step()
    async verifyAddAccountAsksToConnectDevice() {
        await this.receiveAddressPicker.click();
        await this.receiveAccountModalAddAccountButton.click();
        await expect(this.devicePrompt.connectDeviceModal).toBeVisible();

        await this.devicePrompt.connectDeviceModalCloseButton.click();
        await expect(this.devicePrompt.connectDeviceModal).toBeHidden();
        await this.receiveAccountModalCloseButton.click();
        await expect(this.receiveAccountModal).toBeHidden();
    }

    @step()
    async activateNetworkForReceiveAccount(params: ReceiveAccountParams) {
        await this.receiveAddressPicker.click();
        await expect(this.receiveAccountModal).toBeVisible();

        await this.receiveAccountModalActivateNetworkButton.click();

        await this.page.discoveryShouldFinish();

        await expect(this.receiveAccountModal).toBeVisible();
        await this.receiveAccountModalSuiteOption(params).click();
    }
}
