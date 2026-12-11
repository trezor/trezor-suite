import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { type AssetRowOption } from './types';

export type AssetPickerBalanceState = FiatRatesRootState & WalletSettingsRootState;

export const getAssetPickerCryptoAmount = (item: AssetRowOption) =>
    item.type === 'token'
        ? item.token.balance
        : subunitsToUnits({
              value: asAmountSubunit(new BigNumber(item.account.balance)),
              symbol: item.account.symbol,
          }).toFixed();

export const selectAssetPickerFiatAmount = (
    state: AssetPickerBalanceState,
    item: AssetRowOption,
    cryptoAmount: string | undefined,
) => {
    if (!cryptoAmount) return null;

    if (item.type === 'token') {
        return item.token.fiatValue ? asBaseCurrencyAmount(item.token.fiatValue) : null;
    }

    return selectFiatFromCryptoValue(state, cryptoAmount, item.account.symbol);
};
