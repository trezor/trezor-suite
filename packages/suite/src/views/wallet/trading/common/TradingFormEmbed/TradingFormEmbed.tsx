import { useSelector } from 'react-redux';

import { ContextMessage } from '@suite/message-system';
import { selectIsRegionRestricted } from '@suite/regions';
import { type TradingFlowReturnRoute, TradingFlowReturnRouteContext } from '@suite/trading';
import { Context, selectIsAllTradingDisabled } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingType, useBoundTradingAccount } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { type TradingExchangeFormOptions } from '#src/hooks/wallet/trading/form/exchange/useTradingExchangeForm';
import { TradingBuyFormWrapper } from '#src/views/wallet/trading/buy/TradingBuyFormWrapper';
import { TradingAvailabilityGuard } from '#src/views/wallet/trading/common/TradingAvailabilityGuard/TradingAvailabilityGuard';
import { TradingTypeTabs } from '#src/views/wallet/trading/common/TradingTypeTabs/TradingTypeTabs';
import { TradingExchangeFormWrapper } from '#src/views/wallet/trading/exchange/TradingExchangeFormWrapper';
import { TradingSellFormWrapper } from '#src/views/wallet/trading/sell/TradingSellFormWrapper';

type TradingFormOptions = {
    exchange?: TradingExchangeFormOptions;
};

type TradingFormEmbedProps = {
    deviceKey: DeviceKey | undefined;
    type: TradingType;
    account: Account;
    onTypeChange?: (type: TradingType) => void;
    formOptions?: TradingFormOptions;
    returnRoute?: TradingFlowReturnRoute;
};

const TradingFormEmbedForm = ({
    deviceKey,
    type,
    account,
    formOptions,
}: Pick<TradingFormEmbedProps, 'deviceKey' | 'type' | 'account' | 'formOptions'>) => {
    const isBoundToAccount = useBoundTradingAccount(type, account);

    if (!isBoundToAccount) {
        return null;
    }

    switch (type) {
        case 'buy':
            return <TradingBuyFormWrapper key={account.key} deviceKey={deviceKey} />;
        case 'sell':
            return <TradingSellFormWrapper key={account.key} deviceKey={deviceKey} />;
        case 'exchange':
            return (
                <TradingExchangeFormWrapper
                    key={account.key}
                    deviceKey={deviceKey}
                    options={formOptions?.exchange}
                />
            );
        default:
            return exhaustive(type);
    }
};

export const TradingFormEmbed = ({
    deviceKey,
    type,
    account,
    onTypeChange,
    formOptions,
    returnRoute,
}: TradingFormEmbedProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const isAllTradingDisabled = useSelector(selectIsAllTradingDisabled);

    if (isRegionRestricted) {
        return null;
    }

    return (
        <Column gap={16} width="100%" maxWidth={400} alignSelf="center" alignItems="stretch">
            {onTypeChange && !isAllTradingDisabled && (
                <TradingTypeTabs activeType={type} size="large" onTypeChange={onTypeChange} />
            )}
            <ContextMessage context={Context.getTrading(type)} />
            <TradingAvailabilityGuard deviceKey={deviceKey} type={type}>
                <TradingFlowReturnRouteContext.Provider value={returnRoute}>
                    <TradingFormEmbedForm
                        deviceKey={deviceKey}
                        type={type}
                        account={account}
                        formOptions={formOptions}
                    />
                </TradingFlowReturnRouteContext.Provider>
            </TradingAvailabilityGuard>
        </Column>
    );
};
