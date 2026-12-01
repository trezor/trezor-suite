import { type NetworkSymbol } from '@suite-common/wallet-config';
import { type BoxProps } from '@suite-native/atoms';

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
