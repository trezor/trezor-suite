import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectSellFormCryptoId } from '@suite-common/trading';
import { Row } from '@trezor/components';

import { SellAmountField } from './SellAmountField';
import { SellAssetField } from './SellAssetField';
import { SellBalance } from './SellBalance';
import { SellBaseCurrencyAmountField } from './SellBaseCurrencyAmountField';
import { SellFieldError } from './SellFieldError';
import { SellFractionButtons } from './SellFractionButtons';
import { SellNetworkReserveBanner } from './SellNetworkReserveBanner';
import { FormSection } from '../../../components/FormSection/FormSection';

export const SellYouPay = () => {
    const cryptoId = useSelector(selectSellFormCryptoId);

    return (
        <FormSection
            title={<Translation id="TR_TRADING_YOU_PAY" />}
            titleAction={!!cryptoId && <SellFieldError cryptoId={cryptoId} side="crypto" />}
            data-testid="@trading/form/you-pay"
        >
            <Row gap={12} alignItems="center">
                <SellAmountField side="crypto" />
                <SellAssetField />
            </Row>
            <Row gap={8} justifyContent="space-between" alignItems="center" minHeight={20}>
                <SellBaseCurrencyAmountField />
                <Row gap={12} alignItems="center">
                    {!!cryptoId && <SellFractionButtons />}
                    <SellBalance />
                </Row>
            </Row>
            <SellNetworkReserveBanner />
        </FormSection>
    );
};
