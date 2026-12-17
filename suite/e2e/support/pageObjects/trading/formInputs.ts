import { Locator, Page } from '@playwright/test';

import { type TradingCountryCode, getCountrySubdivisionByCode } from '@suite-common/trading';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

import { calculatePercentageOfBalance, step } from '../../common';
import { expect } from '../../testExtends/customMatchers';
import { PaymentMethods, PercentageOfBalanceParams } from '../../types';

export class TradingFormInputs {
    readonly fiatAmount: Locator;
    readonly cryptoAmount: Locator;
    readonly baseCurrencyAmount: Locator;
    readonly currencySelect: Locator;
    readonly currencyOption = (currency: BaseCurrencyCode) =>
        this.page.getByTestId(`@trading/form/currency-picker/option/${currency}`);
    readonly fractionButtons: Locator;
    readonly youPayError: Locator;
    readonly youGetError: Locator;
    readonly youPayAssetSymbol: Locator;
    readonly youGetAssetSymbol: Locator;
    readonly receiveAmount: Locator;
    readonly countrySelect: Locator;
    readonly countryValue: Locator;
    readonly countryOption = (countryCode: TradingCountryCode) =>
        this.page.getByTestId(`@trading/form/country-select/option/${countryCode}`);
    readonly countrySubdivisionSelect: Locator;
    readonly countrySubdivisionValue: Locator;
    readonly countrySubdivisionOption = (subdivisionCode: string) =>
        this.page.getByTestId(`@trading/form/country-subdivision-select/option/${subdivisionCode}`);
    readonly countrySubdivisionSearch: Locator;
    readonly subdivisionRequiredWarning: Locator;
    readonly switchAssetsButton: Locator;
    readonly switchAssetsModal: Locator;
    readonly switchAssetsModalConfirm: Locator;
    readonly paymentMethodSelect: Locator;
    readonly paymentMethodValue: Locator;
    readonly paymentMethodOption = (method: PaymentMethods) =>
        this.page.getByTestId(`@trading/form/payment-method-select/option/${method}`);

    constructor(private readonly page: Page) {
        this.fiatAmount = this.page.getByTestId('@trading/form/fiat-input');
        this.cryptoAmount = this.page.getByTestId('@trading/form/crypto-input');
        this.baseCurrencyAmount = this.page.getByTestId('@trading/form/base-currency-input');
        this.currencySelect = this.page.getByTestId('@trading/form/currency-picker/input');
        this.fractionButtons = this.page.getByTestId('@trading/form/fraction-buttons');
        this.youPayError = this.page.getByTestId('@trading/form/you-pay/error');
        this.youGetError = this.page.getByTestId('@trading/form/you-get/error');
        this.youPayAssetSymbol = this.page
            .getByTestId('@trading/form/you-pay')
            .getByTestId('@asset-picker/display-symbol');
        this.youGetAssetSymbol = this.page
            .getByTestId('@trading/form/you-get')
            .getByTestId('@asset-picker/display-symbol');
        this.receiveAmount = this.page.getByTestId('@trading/form/receive-amount');
        this.countrySelect = this.page.getByTestId('@trading/form/country-select');
        this.countryValue = this.page.getByTestId('@trading/form/country-select/value');
        this.countrySubdivisionSelect = this.page.getByTestId(
            '@trading/form/country-subdivision-select',
        );
        this.countrySubdivisionValue = this.page.getByTestId(
            '@trading/form/country-subdivision-select/value',
        );
        this.countrySubdivisionSearch = this.page.getByTestId(
            '@trading/form/country-subdivision-select/search',
        );
        this.subdivisionRequiredWarning = this.page.getByTestId(
            'trading-offer-subdivision-required',
        );
        this.switchAssetsButton = this.page.getByTestId('@trading/form/switch-assets');
        this.switchAssetsModal = this.page.getByTestId('@trading/form/switch-assets-modal');
        this.switchAssetsModalConfirm = this.page.getByTestId(
            '@trading/form/switch-assets-modal/confirm',
        );
        this.paymentMethodSelect = this.page.getByTestId('@trading/form/payment-method-select');
        this.paymentMethodValue = this.page.getByTestId(
            '@trading/form/payment-method-select/value',
        );
    }

    @step()
    async selectCountryOfResidence(countryCode: TradingCountryCode) {
        const currentCountry = await this.countryValue.innerText();
        if (currentCountry.includes(countryCode)) {
            return;
        }
        await this.countrySelect.click();
        await expect(this.page.modalHeader).toHaveTranslation('TR_TRADING_COUNTRY');
        await this.countryOption(countryCode).click();
        await expect(this.countryValue).toContainText(countryCode);
    }

    @step()
    async selectCountrySubdivision(subdivisionCode: string) {
        await this.countrySubdivisionSelect.click();
        await expect(this.page.modalHeader).toHaveTranslation('TR_TRADING_COUNTRY_SUBDIVISION');
        await this.countrySubdivisionOption(subdivisionCode).click();
        const subdivision = getCountrySubdivisionByCode(subdivisionCode);
        if (!subdivision) {
            throw new Error(`Unknown country subdivision code "${subdivisionCode}"`);
        }
        await expect(this.countrySubdivisionValue).toHaveText(subdivision.name);
    }

    @step()
    async selectFiatCurrency(currencyCode: BaseCurrencyCode) {
        await expect(this.currencySelect).not.toBeEmpty();
        const currentCurrency = await this.currencySelect.innerText();
        if (currentCurrency === currencyCode.toUpperCase()) {
            return;
        }
        await this.currencySelect.click();
        await expect(this.page.modalHeader).toHaveTranslation('TR_CURRENCY');
        await this.currencyOption(currencyCode).click();
        await expect(this.currencySelect).toHaveText(currencyCode.toUpperCase());
    }

    // Selecting also clears the picked provider, so the best offer is recomputed for this method.
    @step()
    async selectPaymentMethod(method: PaymentMethods) {
        await this.paymentMethodSelect.click();
        await this.paymentMethodOption(method).click();
        await expect(this.page.modal).toBeHidden();
    }

    @step()
    async expectInputToBe(params: PercentageOfBalanceParams) {
        const expectedValue = calculatePercentageOfBalance(params);
        await expect.soft(this.cryptoAmount).toHaveValue(expectedValue);
    }

    @step()
    async verifyFractionButtons(balance: string, decimals: number) {
        for (const percentage of [25, 50]) {
            await this.fractionButtons.getByRole('button', { name: `${percentage}%` }).click();
            const expectedValue = new BigNumber(balance)
                .times(percentage / 100)
                .decimalPlaces(decimals)
                .toString();
            await expect(this.cryptoAmount).toHaveValue(expectedValue);
        }
    }
}
