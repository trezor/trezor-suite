import { useSelector } from 'react-redux';

import { selectIsTorEnabled } from '@suite/tor';
import { useSellFormQuote } from '@suite-common/trading';

import { TorWarningBanner } from '../../../components/TorWarningBanner/TorWarningBanner';

export const SellTorWarning = () => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const { quote, isLoading } = useSellFormQuote();

    if (!isTorEnabled || quote || isLoading) {
        return null;
    }

    return <TorWarningBanner message="TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR" />;
};
