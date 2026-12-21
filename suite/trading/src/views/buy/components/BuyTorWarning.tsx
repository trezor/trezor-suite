import { useSelector } from 'react-redux';

import { selectIsTorEnabled } from '@suite/tor';
import { selectSelectedBuyQuote } from '@suite-common/trading';

import { TorWarningBanner } from '../../../components/TorWarningBanner/TorWarningBanner';
import { useBuyQuotes } from '../hooks/useBuyQuotes';

export const BuyTorWarning = () => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const quote = useSelector(selectSelectedBuyQuote);
    const { isLoading } = useBuyQuotes();

    if (!isTorEnabled || quote || isLoading) {
        return null;
    }

    return <TorWarningBanner message="TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR" />;
};
