import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { ApyValue } from './ApyValue';

type EarnRateHeadlineProps = {
    rate: number | null;
    rateKind: StakingRateKind;
    isUpTo?: boolean;
};

export const EarnRateHeadline = ({ rate, rateKind, isUpTo = false }: EarnRateHeadlineProps) => (
    <Text variant="body-sm" color="contentSecondary">
        {isUpTo && (
            <>
                <Translation id="earn.earnScreen.assets.rateUpTo" />{' '}
            </>
        )}
        <Translation
            id={rateKind === 'apr' ? 'earn.aprValueWithLabel' : 'earn.apyValueWithLabel'}
            values={{
                value: (
                    <Text variant="headline-sm" color="contentBrand">
                        <ApyValue apy={rate} rateType={rateKind} />
                    </Text>
                ),
            }}
        />
    </Text>
);
