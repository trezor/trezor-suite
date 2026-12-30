import { useSelector } from 'react-redux';

import { NetworkReserveBanner } from '@suite/amount';
import {
    selectSellFormIsMax,
    selectSellFormNetworkSymbolAndContractAddress,
    useSellFormAmountError,
} from '@suite-common/trading';

export const SellNetworkReserveBanner = () => {
    const { networkSymbol, contractAddress } = useSelector(
        selectSellFormNetworkSymbolAndContractAddress,
    );
    const isMax = useSelector(selectSellFormIsMax);
    const { amountError } = useSellFormAmountError('crypto');

    const isReserveApplied = isMax || amountError?.type === 'networkReserve';

    if (!isReserveApplied || !networkSymbol) {
        return null;
    }

    return <NetworkReserveBanner symbol={networkSymbol} contractAddress={contractAddress} />;
};
