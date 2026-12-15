import { useMemo } from 'react';

import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Column, useScrollShadow } from '@trezor/components';

import { ReduxAccountSearchProvider } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';
import { selectDiscoveryOverallStatus } from '#src/utils/wallet/selectDiscoveryOverallStatus';

import { AccountsList } from './AccountsList';
import { AccountsMenuHeader } from './AccountsMenuHeader';
import { AccountsMenuNotice } from './AccountsMenuNotice';

type AccountsMenuProps = {
    deviceKey: DeviceKey | undefined;
};

export const AccountsMenu = ({ deviceKey }: AccountsMenuProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const discoveryStatus = useSelector(state => selectDiscoveryOverallStatus(state, deviceKey));
    const { scrollElementRef, ScrollSentinels, ShadowTop, ShadowBottom, ShadowContainer } =
        useScrollShadow({
            backgroundColor: 'surfaceFillSunken',
        });
    const { isSidebarCollapsed } = useResponsiveContext();

    // Kept referentially stable so that the shadows switching on and off cannot re-render the
    // list itself.
    const scrollSentinels = useMemo(() => <ScrollSentinels />, [ScrollSentinels]);

    const isDiscoveryEmpty = discoveryStatus?.type === 'discovery-empty';

    if (isDiscoveryEmpty) {
        return null;
    }

    if (!device) {
        if (isSidebarCollapsed) return null;

        return (
            <AccountsMenuNotice>
                <Translation id="TR_ACCOUNT_NO_ACCOUNTS" />
            </AccountsMenuNotice>
        );
    }

    return (
        <ReduxAccountSearchProvider>
            <AccountsMenuHeader deviceKey={deviceKey} />
            <Column minHeight={0}>
                <ShadowContainer>
                    <ShadowTop />
                    <AccountsList
                        deviceKey={deviceKey}
                        scrollElementRef={scrollElementRef}
                        scrollSentinels={scrollSentinels}
                    />
                    <ShadowBottom />
                </ShadowContainer>
            </Column>
        </ReduxAccountSearchProvider>
    );
};
