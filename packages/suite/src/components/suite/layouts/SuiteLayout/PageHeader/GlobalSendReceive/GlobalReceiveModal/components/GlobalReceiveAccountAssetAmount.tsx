import { useSelector } from 'react-redux';

import { AssetItemBalance } from '@suite/assets';
import { type TradingAssetOption } from '@suite-common/trading';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { findToken } from '@suite-common/wallet-utils';

type GlobalReceiveAccountAssetAmountProps = {
    account: Account;
    asset: TradingAssetOption;
};

/** What the account holds of the asset being received, in fiat and in the asset itself. */
export const GlobalReceiveAccountAssetAmount = ({
    account,
    asset,
}: GlobalReceiveAccountAssetAmountProps) => {
    const token = asset.isNativeToken
        ? undefined
        : findToken(account.tokens, asset.contractAddress);
    const tokenAddress = asset.isNativeToken ? undefined : asset.contractAddress;
    // An eligible account need not hold the token yet, which is the point of receiving it.
    const amount = asset.isNativeToken ? account.formattedBalance : (token?.balance ?? '0');

    const fiatAmount = useSelector((state: FiatRatesRootState & WalletSettingsRootState) =>
        selectFiatFromCryptoValue(state, amount, account.symbol, tokenAddress),
    );

    return (
        <AssetItemBalance
            networkSymbol={account.symbol}
            contractAddress={tokenAddress}
            balance={{ cryptoAmount: amount, fiatAmount }}
        />
    );
};
