import { selectIsRegionRestricted } from '@suite/regions';
import { EarnDashboard, EarnPositions, PageHeader, useLayout, useSelector } from '@trezor/suite';

export const EarnPage = () => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    useLayout('Earn', <PageHeader />);

    return isRegionRestricted ? <EarnPositions /> : <EarnDashboard />;
};
