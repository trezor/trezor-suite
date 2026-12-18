import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { AssetSymbol } from '@suite-native/assets';
import { type BottomSheetModalRef } from '@suite-native/atoms';
import { TokenIcon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { ApyValue } from '../earn/ApyValue';
import { EarnRateBreakdownBottomSheet } from '../earn/EarnRateBreakdownBottomSheet';
import { EarnRateBreakdownRow } from '../earn/EarnRateBreakdownRow';

type StakingRateBreakdownBottomSheetProps = {
    ref: BottomSheetModalRef;
    onClose: () => void;
    networkSymbol: NetworkSymbol;
    rate: number;
    rateKind: StakingRateKind;
};

export const StakingRateBreakdownBottomSheet = ({
    ref,
    onClose,
    networkSymbol,
    rate,
    rateKind,
}: StakingRateBreakdownBottomSheetProps) => {
    const isApr = rateKind === 'apr';

    return (
        <EarnRateBreakdownBottomSheet
            ref={ref}
            onClose={onClose}
            title={
                <Translation
                    id={isApr ? 'earn.rateBreakdown.aprTitle' : 'earn.rateBreakdown.apyTitle'}
                />
            }
            footerId={isApr ? 'earn.rateBreakdown.aprFooter' : 'earn.rateBreakdown.apyFooter'}
        >
            <EarnRateBreakdownRow
                icon={
                    <TokenIcon
                        networkSymbol={networkSymbol}
                        tokenSymbol={networkSymbol}
                        size="extraSmall"
                    />
                }
                symbol={<AssetSymbol networkSymbol={networkSymbol} />}
                description={
                    <Translation
                        id={
                            isApr
                                ? 'earn.stakingRate.aprDescription'
                                : 'earn.stakingRate.apyDescription'
                        }
                    />
                }
                value={<ApyValue apy={rate} withLabel rateType={rateKind} />}
            />
        </EarnRateBreakdownBottomSheet>
    );
};
