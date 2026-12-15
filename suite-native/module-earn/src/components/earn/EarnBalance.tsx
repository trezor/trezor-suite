import { useSelector } from 'react-redux';

import {
    type EarnRootState,
    selectEarnTotalFiatAmount,
    selectIsEarnFiatTotalIncomplete,
    selectIsEarnFiatTotalUnavailable,
    useEarnMissingRateTickersQuery,
} from '@suite-common/earn';
import { type DeviceKey } from '@suite-common/suite-types';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Discreet, DiscreetTextTrigger, HStack, Text, VStack } from '@suite-native/atoms';
import { BaseCurrencyAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { BigNumber } from '@trezor/utils';

type EarnBalanceProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnBalance = ({ deviceKey }: EarnBalanceProps) => {
    const { isFiatRatesLoading } = useEarnMissingRateTickersQuery(deviceKey);
    const { yieldOpportunities } = useYieldOpportunities();

    const isFiatTotalIncomplete = useSelector((state: EarnRootState) =>
        selectIsEarnFiatTotalIncomplete(state, yieldOpportunities, isFiatRatesLoading, deviceKey),
    );

    const isFiatTotalUnavailable = useSelector((state: EarnRootState) =>
        selectIsEarnFiatTotalUnavailable(state, yieldOpportunities, isFiatRatesLoading, deviceKey),
    );

    const totalEarnFiatAmount = useSelector((state: EarnRootState) =>
        selectEarnTotalFiatAmount(state, yieldOpportunities, deviceKey),
    );

    return (
        <VStack spacing="sp2">
            <Text variant="body-md" color="contentSecondary">
                <Translation id="earn.earnScreen.depositsCard.title" />
            </Text>

            {isFiatTotalUnavailable ? (
                <Text variant="headline-md">
                    <Translation id="earn.notAvailableShort" />
                </Text>
            ) : (
                <HStack spacing="sp4" alignItems="center">
                    {isFiatTotalIncomplete && <Text variant="headline-md">≈</Text>}
                    <DiscreetTextTrigger>
                        <Discreet textVariant="headline-md">
                            <BaseCurrencyAmountFormatter
                                value={asBaseCurrencyAmount(new BigNumber(totalEarnFiatAmount))}
                                variant="headline-md"
                                isLoading={isFiatRatesLoading}
                            />
                        </Discreet>
                    </DiscreetTextTrigger>
                </HStack>
            )}
        </VStack>
    );
};
