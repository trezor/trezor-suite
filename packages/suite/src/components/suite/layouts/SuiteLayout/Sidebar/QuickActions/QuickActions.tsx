import { UpdateStatusActionBarIcon } from '@suite/desktop-update';
import { SuiteSyncQuickAction } from '@suite/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { Flex } from '@trezor/components';

import { CustomBackend } from './CustomBackend';
import { DebugAndExperimental } from './DebugAndExperimental';
import { HideBalances } from './HideBalances';
import { Tor } from './Tor';

type QuickActionsProps = {
    deviceKey: DeviceKey | undefined;
    isSidebarCollapsed: boolean;
};

export const QuickActions = ({ deviceKey, isSidebarCollapsed }: QuickActionsProps) => (
    <Flex
        gap={16}
        padding={16}
        alignItems="center"
        justifyContent="space-evenly"
        direction={isSidebarCollapsed ? 'column' : 'row'}
    >
        <UpdateStatusActionBarIcon deviceKey={deviceKey} isSidebarCollapsed={isSidebarCollapsed} />
        <DebugAndExperimental />
        <CustomBackend />
        <Tor />
        <SuiteSyncQuickAction />
        <HideBalances />
    </Flex>
);
