import { useSelector } from 'react-redux';

import {
    type EarnRootState,
    selectIsEarnFiatTotalIncomplete,
    useEarnMissingRateTickersQuery,
} from '@suite-common/earn';
import { type DeviceKey } from '@suite-common/suite-types';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type EarnBalanceIncompleteFiatBannerProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnBalanceIncompleteFiatBanner = ({
    deviceKey,
}: EarnBalanceIncompleteFiatBannerProps) => {
    const { yieldOpportunities } = useYieldOpportunities();
    const { isFiatRatesLoading, onRetry } = useEarnMissingRateTickersQuery(deviceKey);

    const isFiatTotalIncomplete = useSelector((state: EarnRootState) =>
        selectIsEarnFiatTotalIncomplete(state, yieldOpportunities, isFiatRatesLoading, deviceKey),
    );

    if (!isFiatTotalIncomplete) return null;

    return (
        <BannerInline
            testID="@earn/balance-card/incomplete-fiat-total"
            intent="warning"
            title={<Translation id="earn.earnScreen.depositsCard.incompleteFiatTotal" />}
            buttonLabel={<Translation id="generic.buttons.retry" />}
            buttonProps={{ priority: 'secondary' }}
            onButtonPress={onRetry}
        />
    );
};
