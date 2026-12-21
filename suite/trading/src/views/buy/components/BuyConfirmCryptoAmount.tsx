import { useSelector } from 'react-redux';

import {
    type NetworksRootState,
    selectIsNativeTokenNetworkNameRedundant,
} from '@suite-common/networks';
import {
    cryptoIdToNetworkSymbolAndContractAddress,
    selectSelectedBuyQuote,
    selectSelectedBuyReceiveAccount,
    selectSelectedBuyReceiveAddress,
    selectSubmittedBuyReceiveExtraField,
} from '@suite-common/trading';

import { CryptoAmountInfoItem } from '../../../components/CryptoAmountInfoItem/CryptoAmountInfoItem';

export const BuyConfirmCryptoAmount = () => {
    const quote = useSelector(selectSelectedBuyQuote);
    const account = useSelector(selectSelectedBuyReceiveAccount);
    const address = useSelector(selectSelectedBuyReceiveAddress);
    const extraField = useSelector(selectSubmittedBuyReceiveExtraField);
    const currencyInfo = cryptoIdToNetworkSymbolAndContractAddress(quote?.cryptoId);
    const { networkSymbol, contractAddress } = currencyInfo;
    const isNetworkNameRedundant = useSelector(
        (state: NetworksRootState) =>
            networkSymbol && selectIsNativeTokenNetworkNameRedundant(state, networkSymbol),
    );

    if (!quote || !networkSymbol) {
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
            isLoading={false}
            asset={{
                networkSymbol,
                contractAddress,
                showNetworkIcon: !!contractAddress || !isNetworkNameRedundant,
            }}
            currencyInfo={currencyInfo}
        />
    );
};
