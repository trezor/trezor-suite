import { type ReactNode } from 'react';

import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { useBottomSheetModal } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { StakingRateBreakdownBottomSheet } from './StakingRateBreakdownBottomSheet';
import { ApyDottedUnderline } from '../earn/ApyDottedUnderline';

type StakingRateDetailsProps = {
    children: ReactNode;
    networkSymbol: NetworkSymbol;
    rate: number | null;
    rateKind: StakingRateKind | null;
};

export const StakingRateDetails = ({
    children,
    networkSymbol,
    rate,
    rateKind,
}: StakingRateDetailsProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    if (rate === null || rateKind === null || !isApyAvailable(rate)) return children;

    return (
        <>
            <ApyDottedUnderline onPress={openModal}>{children}</ApyDottedUnderline>
            <StakingRateBreakdownBottomSheet
                ref={bottomSheetRef}
                onClose={closeModal}
                networkSymbol={networkSymbol}
                rate={rate}
                rateKind={rateKind}
            />
        </>
    );
};
