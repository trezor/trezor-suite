import { useSelector } from 'react-redux';

import { NetworkReserveBanner } from '@suite/amount';
import {
    selectSellFormNetworkSymbolAndContractAddress,
    useSellFormAmountError,
} from '@suite-common/trading';

export const SellNetworkReserveBanner = () => {
    const { networkSymbol, contractAddress } = useSelector(
        selectSellFormNetworkSymbolAndContractAddress,
    );
    const { amountError } = useSellFormAmountError('crypto');

    if (amountError?.type !== 'networkReserve' || !networkSymbol) {
        return null;
    }

    return <NetworkReserveBanner symbol={networkSymbol} contractAddress={contractAddress} />;
};
