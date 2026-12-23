import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import {
    type TradingAmountType,
    getTradingAmountErrorLimit,
    selectSellFormFiatCurrency,
    selectSellFormIsAmountInSats,
    selectSellFormNetworkSymbol,
    useSellFormAmountError,
} from '@suite-common/trading';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useAmountErrorMessage } from '../../../hooks/useAmountErrorMessage';
import { useSellFormActions } from '../hooks/useSellFormActions';

type SellFieldErrorProps = {
    cryptoId: CryptoId;
    side: TradingAmountType;
};

export const SellFieldError = ({ cryptoId, side }: SellFieldErrorProps) => {
    const fiatCurrency = useSelector(selectSellFormFiatCurrency);
    const networkSymbol = useSelector(selectSellFormNetworkSymbol);
    const isAmountInSats = useSelector(selectSellFormIsAmountInSats);
    const { amountError, isQuoteLoading } = useSellFormAmountError(side);
    const errorMessage = useAmountErrorMessage({
        amountError,
        fiatCurrency,
        cryptoId,
        networkSymbol,
        isAmountInSats,
    });
    const { fillAmountLimit } = useSellFormActions();

    const canFillAmountLimit = !!amountError && !!getTradingAmountErrorLimit(amountError);

    return (
        <FieldErrorBadge
            errorMessage={isQuoteLoading ? undefined : errorMessage}
            onClick={canFillAmountLimit ? fillAmountLimit : undefined}
            data-testid={`@trading/form/${side === 'crypto' ? 'you-pay' : 'you-get'}/error`}
        />
    );
};
