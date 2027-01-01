import { DetailAssetRow } from '../../../components/Detail/DetailAssetRow';
import { useDetailAsset } from '../../../hooks/useDetailAsset';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

export const SellDetailCryptoAmount = () => {
    const { trade, sendAccount } = useSellDetailTrade();
    const cryptoId = trade?.data.cryptoCurrency;
    const amount = trade?.data.cryptoStringAmount;
    const { isLoading, asset, currencyInfo } = useDetailAsset(cryptoId);

    if (!cryptoId || !amount) {
        return null;
    }

    return (
        <DetailAssetRow
            label="TR_TRADING_YOU_PAY"
            direction="send"
            account={sendAccount}
            amount={amount}
            isLoading={isLoading}
            asset={asset}
            currencyInfo={currencyInfo}
        />
    );
};
