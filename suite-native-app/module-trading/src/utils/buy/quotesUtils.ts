import type { CoinInfo, PlatformsInfo } from 'invity-api';

import { type NetworkMetadata } from '@suite-common/networks';
import { invariant } from '@suite-common/suite-utils';
import {
    type TradingBuyFormProps,
    type TradingPaymentMethodListProps,
    createAssetOption,
    getCurrencyLabel,
} from '@suite-common/trading';
import type { BuyFormType } from '@suite-native/trading-types';

import { getReceiveAccountAddressText } from '../general/receiveAccountUtils';

export const getPaymentMethodFromBuyForm = (
    form: BuyFormType,
): TradingPaymentMethodListProps | undefined => {
    const quote = form.getValues('quote');

    if (quote) {
        const { paymentMethodName: label, paymentMethod: value } = quote;
        if (label && value) {
            return { label, value };
        }
    }

    return undefined;
};

export const tradingBuyFormToTradingBuyFormProps = (
    form: BuyFormType,
    coinInfo: CoinInfo | undefined,
    platformInfo: PlatformsInfo | undefined,
    networkConfigs: readonly NetworkMetadata[],
): TradingBuyFormProps => {
    const [
        asset,
        fiatCurrency,
        fiatValue,
        cryptoValue,
        amountInCrypto,
        country,
        countrySubdivision,
        receiveAccount,
    ] = form.getValues([
        'asset',
        'fiatCurrency',
        'fiatValue',
        'cryptoValue',
        'amountInCrypto',
        'country',
        'countrySubdivision',
        'receiveAccount',
    ]);
    const currencyName = getCurrencyLabel(fiatCurrency);

    invariant(currencyName, 'Currency is required');
    invariant(asset, 'Asset is required');
    invariant(coinInfo, 'CoinInfo is required');

    const receiveAddress = getReceiveAccountAddressText(receiveAccount);

    return {
        fiatInput: fiatValue,
        cryptoInput: cryptoValue,
        currencySelect: {
            value: fiatCurrency,
            label: currencyName,
        },
        cryptoSelect: createAssetOption({
            cryptoId: asset.cryptoId,
            coinInfo,
            platformInfo,
            networkConfigs,
        })!,
        countrySelect: country,
        countrySubdivisionSelect: countrySubdivision,
        paymentMethod: getPaymentMethodFromBuyForm(form),
        amountInCrypto,
        receiveAddress,
    };
};
