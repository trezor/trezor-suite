import { Translation } from '@suite/intl';
import { Row } from '@trezor/components';

import { BuyAmountField } from './BuyAmountField';
import { BuyAssetField } from './BuyAssetField/BuyAssetField';
import { BuyBaseCurrencyAmountField } from './BuyBaseCurrencyAmountField';
import { BuyFieldError } from './BuyFieldError';
import { FormSection } from '../../../components/FormSection/FormSection';

export const BuyYouGet = () => (
    <FormSection
        title={<Translation id="TR_TRADING_YOU_GET" />}
        titleAction={<BuyFieldError side="crypto" data-testid="@trading/form/you-get/error" />}
        data-testid="@trading/form/you-get"
    >
        <Row gap={12} alignItems="center">
            <BuyAmountField side="crypto" data-testid="@trading/form/crypto-input" />
            <BuyAssetField />
        </Row>
        <Row minHeight={20}>
            <BuyBaseCurrencyAmountField />
        </Row>
    </FormSection>
);
