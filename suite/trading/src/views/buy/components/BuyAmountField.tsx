import { selectLanguage } from '@suite/settings';

import { AmountInput } from '../../../components/AmountInput/AmountInput';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import {
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormCryptoAmount,
    selectBuyFormFiatAmount,
    selectBuyFormIsAmountLoading,
} from '../state/buyFormSelectors';

type BuyAmountFieldProps = {
    side: 'fiat' | 'crypto';
    'data-testid': string;
};

export const BuyAmountField = ({ side, 'data-testid': dataTestId }: BuyAmountFieldProps) => {
    const isCrypto = side === 'crypto';
    const locale = useBuyFormSelector(selectLanguage);
    const value = useBuyFormSelector(
        isCrypto ? selectBuyFormCryptoAmount : selectBuyFormFiatAmount,
    );
    const amountInCrypto = useBuyFormSelector(selectBuyFormAmountInCrypto);
    const amountError = useBuyFormSelector(selectBuyFormAmountError);
    const isLoading = useBuyFormSelector(state => selectBuyFormIsAmountLoading(state, side));
    const { changeAmount } = useBuyFormActions();

    const isActive = amountInCrypto === isCrypto;

    return (
        <AmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: side })}
            locale={locale}
            hasError={isActive && !!amountError}
            isLoading={isLoading}
            data-testid={dataTestId}
        />
    );
};
