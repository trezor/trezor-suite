import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type EarnRootState,
    selectEarnTotalFiatAmount,
    selectIsEarnFiatTotalIncomplete,
    selectIsEarnFiatTotalUnavailable,
    useEarnMissingRateTickersQuery,
} from '@suite-common/earn';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Discreet, DiscreetTextTrigger, HStack, Text, VStack } from '@suite-native/atoms';
import { BaseCurrencyAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { BigNumber } from '@trezor/utils';

export const EarnBalance = () => {
    const { isFiatRatesLoading } = useEarnMissingRateTickersQuery();
    const { yieldOpportunities } = useYieldOpportunities();

    const isFiatTotalIncomplete = useSelector((state: EarnRootState) =>
        selectIsEarnFiatTotalIncomplete(
            state,
            yieldOpportunities,
            isFiatRatesLoading,
            selectSelectedDeviceKey(state),
        ),
    );

    const isFiatTotalUnavailable = useSelector((state: EarnRootState) =>
        selectIsEarnFiatTotalUnavailable(
            state,
            yieldOpportunities,
            isFiatRatesLoading,
            selectSelectedDeviceKey(state),
        ),
    );

    const totalEarnFiatAmount = useSelector((state: EarnRootState) =>
        selectEarnTotalFiatAmount(state, yieldOpportunities, selectSelectedDeviceKey(state)),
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
