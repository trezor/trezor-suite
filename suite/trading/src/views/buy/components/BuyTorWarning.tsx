import { useSelector } from 'react-redux';

import { selectIsTorEnabled } from '@suite/tor';
import { selectBuyFormHasQuote, selectBuyFormIsFetchingQuotes } from '@suite-common/trading';

import { TorWarningBanner } from '../../../components/TorWarningBanner/TorWarningBanner';

export const BuyTorWarning = () => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const hasQuote = useSelector(selectBuyFormHasQuote);
    const isFetchingQuotes = useSelector(selectBuyFormIsFetchingQuotes);

    if (!isTorEnabled || hasQuote || isFetchingQuotes) {
        return null;
    }

    return <TorWarningBanner message="TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR" />;
};
