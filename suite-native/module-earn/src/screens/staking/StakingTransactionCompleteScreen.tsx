import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { useNetworkStakingPeriods, useNetworkStakingRate } from '@suite-common/earn-staking';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Text } from '@suite-native/atoms';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { type RootStackParamList, type RootStackRoutes } from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';

import { ApyValue } from '../../components/earn/ApyValue';
import { EarnCompleteScreenContent } from '../../components/earn/EarnCompleteScreenContent';
import { StakingRateDetails } from '../../components/staking/StakingRateDetails';
import { getTransactionCompleteRows } from '../../components/staking/TransactionCompleteScreenPresets';
import { type EarnFormDraftPrefix } from '../../types';

const titleTranslationId: Record<EarnFormDraftPrefix, TxKeyPath> = {
    stake: 'earn.transactionCompleteScreen.stakeTitle',
    unstake: 'earn.transactionCompleteScreen.unstakeTitle',
    claim: 'earn.transactionCompleteScreen.claimTitle',
};

const amountLabelTranslationId: Record<EarnFormDraftPrefix, TxKeyPath> = {
    stake: 'earn.transactionCompleteScreen.stakeAmountLabel',
    unstake: 'earn.transactionCompleteScreen.unstakeAmountLabel',
    claim: 'earn.transactionCompleteScreen.claimAmountLabel',
};

type RouteProps = RouteProp<RootStackParamList, RootStackRoutes.StakingTransactionComplete>;

export const StakingTransactionCompleteScreen = () => {
    const route = useRoute<RouteProps>();
    const { accountKey, stakeType, amountInBaseUnits, productId } = route.params;
    const navigation = useNavigation();
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    // Only a stake shows its rate and entry period.
    const stakedNetworkSymbol =
        stakeType === 'stake' && !isRegionRestricted ? (account?.symbol ?? null) : null;
    const { entryPeriodDays } = useNetworkStakingPeriods(stakedNetworkSymbol);
    const { rate, rateKind } = useNetworkStakingRate({
        networkSymbol: stakedNetworkSymbol,
        accountKey,
    });

    const rows = useMemo(() => {
        if (!account) return [];

        const apyValue =
            stakedNetworkSymbol && isApyAvailable(rate) ? (
                <StakingRateDetails networkSymbol={account.symbol} rate={rate} rateKind={rateKind}>
                    <Text variant="body-md" color="contentBrand">
                        <ApyValue apy={rate} />
                    </Text>
                </StakingRateDetails>
            ) : undefined;

        return getTransactionCompleteRows({
            accountSymbol: account.symbol,
            amountInBaseUnits,
            amountLabel: <Translation id={amountLabelTranslationId[stakeType]} />,
            apyValue,
        });
    }, [stakeType, account, amountInBaseUnits, stakedNetworkSymbol, rate, rateKind]);

    return (
        <EarnCompleteScreenContent
            type={stakeType}
            feedbackContext={{ feature: 'staking', productId }}
            buttonTranslationId="earn.transactionCompleteScreen.doneButton"
            onButtonPress={navigation.goBack}
            rows={rows}
            title={<Translation id={titleTranslationId[stakeType]} />}
            subtitle={
                stakedNetworkSymbol &&
                entryPeriodDays !== null && (
                    <Translation
                        id="earn.transactionCompleteScreen.stakeDescription"
                        values={{ days: entryPeriodDays }}
                    />
                )
            }
        />
    );
};
