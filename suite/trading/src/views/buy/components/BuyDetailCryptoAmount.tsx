import { useSelector } from 'react-redux';

import {
    type NetworksRootState,
    selectIsNativeTokenNetworkNameRedundant,
} from '@suite-common/networks';
import { cryptoIdToNetworkSymbolAndContractAddress, useTradingAssets } from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';

import { DetailAssetRow } from '../../../components/Detail/DetailAssetRow';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailCryptoAmount = () => {
    const { trade } = useBuyDetailTrade();
    const receiveAccount = useSelector(
        (state: AccountsRootState) =>
            selectAccountByKey(state, trade?.receiveAccountKey) ?? undefined,
    );
    const { createAssetOptionFromCryptoId } = useTradingAssets();
    const cryptoId = trade?.data.receiveCurrency;
    const amount = trade?.data.receiveStringAmount;
    const asset = createAssetOptionFromCryptoId(cryptoId);
    const isNetworkNameRedundant = useSelector((state: NetworksRootState) =>
        selectIsNativeTokenNetworkNameRedundant(state, asset.networkSymbol),
    );

    if (!cryptoId || !amount) {
        return null;
    }

    return (
        <DetailAssetRow
            label="TR_TRADING_YOU_GET"
            direction="receive"
            account={receiveAccount}
            amount={amount}
            isLoading={asset.id !== cryptoId}
            asset={{
                networkSymbol: asset.networkSymbol,
                contractAddress: asset.isNativeToken ? undefined : asset.contractAddress,
                showNetworkIcon: !asset.isNativeToken || !isNetworkNameRedundant,
            }}
            currencyInfo={cryptoIdToNetworkSymbolAndContractAddress(cryptoId)}
        />
    );
};
