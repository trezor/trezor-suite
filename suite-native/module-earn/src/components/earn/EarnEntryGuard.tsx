import { type ReactElement } from 'react';
import { useSelector } from 'react-redux';

import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';

export const EarnRegionRestrictedBanner = () => (
    <BannerInline intent="info" title={<Translation id="earn.earnScreen.regionRestricted" />} />
);

export const EarnRegionRestrictedScreen = () => (
    <Screen header={<ScreenHeader closeActionType="back" />}>
        <EarnRegionRestrictedBanner />
    </Screen>
);

type EarnEntryGuardProps = {
    children?: ReactElement;
};

export const EarnEntryGuard = ({ children }: EarnEntryGuardProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    return isRegionRestricted ? <EarnRegionRestrictedScreen /> : (children ?? null);
};
