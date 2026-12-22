import { useSelector } from 'react-redux';

import { useBuyFormQuote } from '@suite-common/trading';

import {
    type BuyFormReceiveSelectorState,
    selectBuyFormReceiveAddress,
} from '../state/buyFormReceiveSelectors';

/**
 * The receive address of the buy form. The quote decides whether an external one is allowed.
 */
export const useBuyFormReceiveAddress = () => {
    const { quote } = useBuyFormQuote();
    const canUseExternalAddress = quote?.canUseExternalAddress ?? true;
    const receiveAddress = useSelector((state: BuyFormReceiveSelectorState) =>
        selectBuyFormReceiveAddress(state, canUseExternalAddress),
    );

    return { receiveAddress, canUseExternalAddress };
};
