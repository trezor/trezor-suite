import { copyToClipboardWithToast } from '@suite/address';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { DetailTradeInfo } from '../../../components/Detail/DetailTradeInfo';
import { PaymentMethodType } from '../../../components/PaymentMethod/PaymentMethodType';
import { PaymentMethodInfoItem } from '../../../components/PaymentMethodInfoItem/PaymentMethodInfoItem';
import { ProviderInfoItem } from '../../../components/ProviderInfoItem/ProviderInfoItem';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

export const SellDetailTradeInfo = () => {
    const { trade, provider, providerLogoUrl } = useSellDetailTrade();
    const { dispatch } = useServices(injectDispatch);

    if (!trade) {
        return null;
    }

    const { orderId } = trade.data;

    const copyOrderId = () => dispatch(copyToClipboardWithToast(orderId ?? ''));

    return (
        <DetailTradeInfo orderId={orderId} onCopyOrderId={copyOrderId} date={trade.date}>
            {!!trade.data.paymentMethod && (
                <PaymentMethodInfoItem label="TR_TRADING_RECEIVE_METHOD">
                    <PaymentMethodType
                        method={trade.data.paymentMethod}
                        methodName={trade.data.paymentMethodName}
                    />
                </PaymentMethodInfoItem>
            )}
            <ProviderInfoItem
                isLoading={false}
                name={provider?.companyName ?? ''}
                logoUrl={providerLogoUrl}
            />
        </DetailTradeInfo>
    );
};
