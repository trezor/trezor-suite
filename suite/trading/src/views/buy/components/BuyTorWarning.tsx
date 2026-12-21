import { useSelector } from 'react-redux';

import { selectIsTorEnabled } from '@suite/tor';

import { TorWarningBanner } from '../../../components/TorWarningBanner/TorWarningBanner';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';

export const BuyTorWarning = () => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const { quote, isLoading } = useBuyFormQuoteState();

    if (!isTorEnabled || quote || isLoading) {
        return null;
    }

    return <TorWarningBanner message="TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR" />;
};
