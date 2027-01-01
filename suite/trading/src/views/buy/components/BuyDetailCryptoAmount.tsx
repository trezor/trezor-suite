import { useSelector } from 'react-redux';

import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';

import { DetailAssetRow } from '../../../components/Detail/DetailAssetRow';
import { useDetailAsset } from '../../../hooks/useDetailAsset';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailCryptoAmount = () => {
    const { trade } = useBuyDetailTrade();
    const receiveAccount = useSelector(
        (state: AccountsRootState) =>
            selectAccountByKey(state, trade?.receiveAccountKey) ?? undefined,
    );
    const cryptoId = trade?.data.receiveCurrency;
    const amount = trade?.data.receiveStringAmount;
    const { isLoading, asset, currencyInfo } = useDetailAsset(cryptoId);

    if (!cryptoId || !amount) {
        return null;
    }

    return (
        <DetailAssetRow
            label="TR_TRADING_YOU_GET"
            direction="receive"
            account={receiveAccount}
            amount={amount}
            isLoading={isLoading}
            asset={asset}
            currencyInfo={currencyInfo}
        />
    );
};
