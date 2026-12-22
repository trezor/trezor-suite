import { useSelector } from 'react-redux';

import { selectIsTorEnabled } from '@suite/tor';
import { useBuyFormQuote } from '@suite-common/trading';

import { TorWarningBanner } from '../../../components/TorWarningBanner/TorWarningBanner';

export const BuyTorWarning = () => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const { quote, isLoading } = useBuyFormQuote();

    if (!isTorEnabled || quote || isLoading) {
        return null;
    }

    return <TorWarningBanner message="TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR" />;
};
