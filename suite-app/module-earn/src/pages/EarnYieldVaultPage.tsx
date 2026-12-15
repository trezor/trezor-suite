import { useMemo } from 'react';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    YieldVaultDetail,
    YieldVaultDetailPageHeader,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnYieldVaultPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const pageHeader = useMemo(() => <YieldVaultDetailPageHeader />, []);

    useLayout('Earn', pageHeader);

    return <YieldVaultDetail deviceKey={selectedDeviceKey} />;
};
