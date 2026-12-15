import { useMemo } from 'react';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    StakingPositionDetail,
    StakingPositionDetailPageHeader,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnStakingPositionPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const pageHeader = useMemo(() => <StakingPositionDetailPageHeader />, []);

    useLayout('Earn', pageHeader);

    return <StakingPositionDetail deviceKey={selectedDeviceKey} />;
};
