import { useSelector } from 'react-redux';

import {
    type TradingAmountType,
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    useBuyFormAmount,
} from '@suite-common/trading';

import { AmountInput } from '../../../components/AmountInput/AmountInput';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

type BuyAmountFieldProps = {
    side: TradingAmountType;
    'data-testid': string;
};

export const BuyAmountField = ({ side, 'data-testid': dataTestId }: BuyAmountFieldProps) => {
    const amountInCrypto = useSelector(selectBuyFormAmountInCrypto);
    const amountError = useSelector(selectBuyFormAmountError);
    const { value, isLoading } = useBuyFormAmount(side);
    const { changeAmount } = useBuyFormActions();

    const isActive = amountInCrypto === (side === 'crypto');

    return (
        <AmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: side })}
            hasError={isActive && !!amountError}
            isLoading={isLoading}
            data-testid={dataTestId}
        />
    );
};
