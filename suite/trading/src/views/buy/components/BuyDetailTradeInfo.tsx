import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { copyToClipboard } from '@trezor/dom-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { DetailTradeInfo } from '../../../components/Detail/DetailTradeInfo';
import { PaymentMethodType } from '../../../components/PaymentMethod/PaymentMethodType';
import { PaymentMethodInfoItem } from '../../../components/PaymentMethodInfoItem/PaymentMethodInfoItem';
import { ProviderInfoItem } from '../../../components/ProviderInfoItem/ProviderInfoItem';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailTradeInfo = () => {
    const { trade, provider, providerLogoUrl } = useBuyDetailTrade();
    const { dispatch } = useServices(injectDispatch);

    if (!trade) {
        return null;
    }

    const orderId = trade.data.paymentId;

    const copyOrderId = async () => {
        const result = await copyToClipboard(orderId ?? '');

        if (typeof result !== 'string') {
            dispatch(notificationsActions.addToast({ type: 'copy-to-clipboard' }));
        }
    };

    return (
        <DetailTradeInfo orderId={orderId} onCopyOrderId={copyOrderId} date={trade.date}>
            {!!trade.data.paymentMethod && (
                <PaymentMethodInfoItem label="TR_TRADING_PAYMENT_METHOD">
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
