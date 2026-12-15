import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';

import { useRedirectOnPassphraseCompletion } from '../useRedirectOnPassphraseCompletion';

export const PassphraseFlowDoneRedirect = ({ children }: { children?: ReactNode }) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useRedirectOnPassphraseCompletion(selectedDeviceKey);

    return children ?? null;
};
