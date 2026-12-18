import { Translation } from '@suite/intl';
import { Row } from '@trezor/components';

import { BuyAmountField } from './BuyAmountField';
import { BuyFiatCurrencyField } from './BuyFiatCurrencyField/BuyFiatCurrencyField';
import { BuyFieldError } from './BuyFieldError';
import { FormSection } from '../../../components/FormSection/FormSection';

export const BuyYouPay = () => (
    <FormSection
        title={<Translation id="TR_TRADING_YOU_PAY" />}
        titleAction={<BuyFieldError side="fiat" data-testid="@trading/form/you-pay/error" />}
        data-testid="@trading/form/you-pay"
    >
        <Row gap={12} alignItems="center">
            <BuyAmountField side="fiat" data-testid="@trading/form/fiat-input" />
            <BuyFiatCurrencyField />
        </Row>
    </FormSection>
);
