import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectSellFormCryptoId } from '@suite-common/trading';
import { Row } from '@trezor/components';

import { SellAmountField } from './SellAmountField';
import { SellFiatCurrencyField } from './SellFiatCurrencyField';
import { SellFieldError } from './SellFieldError';
import { FormSection } from '../../../components/FormSection/FormSection';

export const SellYouGet = () => {
    const cryptoId = useSelector(selectSellFormCryptoId);

    return (
        <FormSection
            title={<Translation id="TR_TRADING_YOU_GET" />}
            titleAction={!!cryptoId && <SellFieldError cryptoId={cryptoId} side="fiat" />}
            data-testid="@trading/form/you-get"
        >
            <Row gap={12} alignItems="center">
                <SellAmountField side="fiat" />
                <SellFiatCurrencyField />
            </Row>
        </FormSection>
    );
};
