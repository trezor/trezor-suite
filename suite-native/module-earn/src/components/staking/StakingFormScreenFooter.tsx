import { useNetworkStakingRate } from '@suite-common/earn-staking';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Button } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnEstimatedRewards } from '../earn/EarnEstimatedRewards';
import { EarnScreenFooter } from '../earn/EarnScreenFooter';

type StakingFormScreenFooterProps = {
    symbol: NetworkSymbol;
    amountValue: string;
    isDisabled: boolean;
    onPress: () => void;
};

export const StakingFormScreenFooter = ({
    symbol,
    amountValue,
    isDisabled,
    onPress,
}: StakingFormScreenFooterProps) => {
    const { translate } = useTranslate();

    const { rate } = useNetworkStakingRate({ networkSymbol: symbol });

    const isRewardsBoxVisible = isApyAvailable(rate) && !!amountValue && !isDisabled;

    return (
        <EarnScreenFooter
            noHorizontalPadding
            estimatedRewards={
                isRewardsBoxVisible && (
                    <EarnEstimatedRewards
                        amountValue={amountValue}
                        apy={rate}
                        label={<Translation id="earn.stakingFormScreen.estimatedRewardsLabel" />}
                        symbol={symbol}
                    />
                )
            }
        >
            <Button
                accessibilityRole="button"
                accessibilityLabel={translate('generic.validateForm')}
                onPress={onPress}
                isDisabled={isDisabled}
            >
                <Translation id="generic.buttons.continue" />
            </Button>
        </EarnScreenFooter>
    );
};
