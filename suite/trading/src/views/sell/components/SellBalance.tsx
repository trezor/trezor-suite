import { useSelector } from 'react-redux';

import {
    selectSellFormBalance,
    selectSellFormNetworkSymbol,
    selectSellFormTokenDecimals,
} from '@suite-common/trading';

import { Balance } from '../../../components/Balance/Balance';

export const SellBalance = () => {
    const balance = useSelector(selectSellFormBalance);
    const networkSymbol = useSelector(selectSellFormNetworkSymbol);
    const tokenDecimals = useSelector(selectSellFormTokenDecimals);

    if (!balance || !networkSymbol) {
        return null;
    }

    return (
        <Balance balance={balance} networkSymbol={networkSymbol} tokenDecimals={tokenDecimals} />
    );
};
