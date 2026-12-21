import { useSelector } from 'react-redux';

import {
    type NetworksRootState,
    selectIsNativeTokenNetworkNameRedundant,
} from '@suite-common/networks';
import {
    cryptoIdToNetworkSymbolAndContractAddress,
    selectSelectedBuyReceiveAccount,
    selectSelectedBuyReceiveAddress,
    selectSubmittedBuyQuote,
    selectSubmittedBuyReceiveExtraField,
    useTradingAssets,
} from '@suite-common/trading';

import { CryptoAmountInfoItem } from '../../../components/CryptoAmountInfoItem/CryptoAmountInfoItem';

export const BuyConfirmCryptoAmount = () => {
    const quote = useSelector(selectSubmittedBuyQuote);
    const account = useSelector(selectSelectedBuyReceiveAccount);
    const address = useSelector(selectSelectedBuyReceiveAddress);
    const extraField = useSelector(selectSubmittedBuyReceiveExtraField);
    const { createAssetOptionFromCryptoId } = useTradingAssets();
    const cryptoId = quote?.cryptoId;
    const asset = createAssetOptionFromCryptoId(cryptoId);
    const isNetworkNameRedundant = useSelector((state: NetworksRootState) =>
        selectIsNativeTokenNetworkNameRedundant(state, asset.networkSymbol),
    );

    if (!quote || !cryptoId) {
        return null;
    }

    return (
        <CryptoAmountInfoItem
            label="TR_TRADING_YOU_GET"
            direction="receive"
            account={account}
            address={address}
            extraField={extraField}
            amount={quote.cryptoAmount}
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
