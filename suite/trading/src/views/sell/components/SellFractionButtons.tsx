import { useSelector } from 'react-redux';

import {
    type TradingFractionButton,
    selectSellFormIsBalanceZero,
    selectSellFormIsMax,
    useSellFormCompose,
    useSellFormQuote,
} from '@suite-common/trading';

import { FractionButtons } from '../../../components/FractionButtons/FractionButtons';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellFractionButtons = () => {
    const isBalanceZero = useSelector(selectSellFormIsBalanceZero);
    const isMax = useSelector(selectSellFormIsMax);
    const { quote, isQuotePending } = useSellFormQuote();
    const { composed, hasFailed, retry } = useSellFormCompose();
    const { applyFraction } = useSellFormActions();

    const handleSelect = (button: TradingFractionButton) => {
        applyFraction({
            button,
            feeInSubunits: composed?.transaction.fee,
            quote: isQuotePending ? undefined : quote,
        });

        if (button === 'max' && isMax && hasFailed) {
            retry();
        }
    };

    return <FractionButtons isBalanceZero={isBalanceZero} onSelect={handleSelect} />;
};
