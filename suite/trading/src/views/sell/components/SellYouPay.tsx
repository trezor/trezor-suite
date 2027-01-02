import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    selectSellFormCryptoId,
    selectSellFormNetworkSymbolAndContractAddress,
} from '@suite-common/trading';
import { Row } from '@trezor/components';

import { SellAmountField } from './SellAmountField';
import { SellBaseCurrencyAmountField } from './SellBaseCurrencyAmountField';
import { SellFieldError } from './SellFieldError';
import { SellNetworkReserveBanner } from './SellNetworkReserveBanner';
import { AssetLabel } from '../../../components/AssetSelect/AssetLabel';
import { FormSection } from '../../../components/FormSection/FormSection';

export const SellYouPay = () => {
    const cryptoId = useSelector(selectSellFormCryptoId);
    const { networkSymbol, contractAddress } = useSelector(
        selectSellFormNetworkSymbolAndContractAddress,
    );

    return (
        <FormSection
            title={<Translation id="TR_TRADING_YOU_PAY" />}
            titleAction={!!cryptoId && <SellFieldError cryptoId={cryptoId} side="crypto" />}
            data-testid="@trading/form/you-pay"
        >
            <Row gap={12} alignItems="center">
                <SellAmountField side="crypto" />
                {!!networkSymbol && (
                    <AssetLabel networkSymbol={networkSymbol} contractAddress={contractAddress} />
                )}
            </Row>
            <Row minHeight={20}>
                <SellBaseCurrencyAmountField />
            </Row>
            <SellNetworkReserveBanner />
        </FormSection>
    );
};
