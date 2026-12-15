import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type EarnRootState,
    selectIsEarnFiatTotalIncomplete,
    useEarnMissingRateTickersQuery,
} from '@suite-common/earn';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

export const EarnBalanceIncompleteFiatBanner = () => {
    const { yieldOpportunities } = useYieldOpportunities();
    const { isFiatRatesLoading, onRetry } = useEarnMissingRateTickersQuery();

    const isFiatTotalIncomplete = useSelector((state: EarnRootState) =>
        selectIsEarnFiatTotalIncomplete(
            state,
            yieldOpportunities,
            isFiatRatesLoading,
            selectSelectedDeviceKey(state),
        ),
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
