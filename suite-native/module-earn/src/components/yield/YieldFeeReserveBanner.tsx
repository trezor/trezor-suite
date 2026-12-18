import { type BoxProps } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { FeeReserveBanner } from '../earn/FeeReserveBanner';

type YieldFeeReserveBannerProps = BoxProps & {
    amount: string | null;
    networkSymbol: NetworkSymbol;
};

export const YieldFeeReserveBanner = ({
    amount,
    networkSymbol,
    ...boxProps
}: YieldFeeReserveBannerProps) => {
    if (!amount) return null;

    return (
        <FeeReserveBanner
            networkSymbol={networkSymbol}
            amount={amount}
            intent="info"
            translationId="earn.yieldDepositFlowScreen.alerts.feeReserveTopUp.title"
            {...boxProps}
        />
    );
};
