import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type SuiteSyncDataRootState, selectSuiteSyncWalletLabel } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { type CombinedLabelingState, selectIsLabellingAllowed } from '@suite-native/labeling';
import type { StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';

type WalletLabelProps = {
    deviceStaticSessionId: StaticSessionId | undefined;
    deviceKey: DeviceKey | undefined;
    fallbackLabel: ReactNode;
};

export const WalletLabel = ({
    deviceStaticSessionId,
    deviceKey,
    fallbackLabel,
}: WalletLabelProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, deviceKey),
    );

    const label = useSelector((state: SuiteSyncDataRootState) => {
        if (!deviceStaticSessionId) return null;
        const { walletDescriptor } = parseStaticSessionId(deviceStaticSessionId);

        return selectSuiteSyncWalletLabel(state, walletDescriptor);
    });

    return !isLabellingAllowed || label === null ? fallbackLabel : label;
};
