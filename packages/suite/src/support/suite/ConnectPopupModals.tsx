import { memo } from 'react';

import { selectSelectedDeviceKey } from '@suite-common/device';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useConnectPopupModals } from './useConnectPopupModals';

export const ConnectPopupModals = memo(() => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useConnectPopupModals(selectedDeviceKey);

    return null;
});

ConnectPopupModals.displayName = 'ConnectPopupModals';
