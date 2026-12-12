import { selectIsTorEnabled } from '@suite/tor';
import { selectBuyFormHasQuote, selectBuyFormIsFetchingQuotes } from '@suite-common/trading';

import { TorWarningBanner } from '../../../components/TorWarningBanner/TorWarningBanner';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyTorWarning = () => {
    const isTorEnabled = useBuyFormSelector(selectIsTorEnabled);
    const hasQuote = useBuyFormSelector(selectBuyFormHasQuote);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);

    if (!isTorEnabled || hasQuote || isFetchingQuotes) {
        return null;
    }

    return <TorWarningBanner message="TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR" />;
};
