import { UpdateStatusActionBarIcon } from '@suite/desktop-update';
import { SuiteSyncQuickAction } from '@suite/suite-sync';
import { Flex } from '@trezor/components';

import { CustomBackend } from './CustomBackend';
import { DebugAndExperimental } from './DebugAndExperimental';
import { HideBalances } from './HideBalances';
import { Tor } from './Tor';

type QuickActionsProps = {
    isSidebarCollapsed: boolean;
    isHideBalancesShown?: boolean;
};

export const QuickActions = ({
    isSidebarCollapsed,
    isHideBalancesShown = true,
}: QuickActionsProps) => (
    <Flex
        gap={16}
        padding={16}
        alignItems="center"
        justifyContent="space-evenly"
        direction={isSidebarCollapsed ? 'column' : 'row'}
    >
        <UpdateStatusActionBarIcon isSidebarCollapsed={isSidebarCollapsed} />
        <DebugAndExperimental />
        <CustomBackend />
        <Tor />
        <SuiteSyncQuickAction />
        {isHideBalancesShown && <HideBalances />}
    </Flex>
);
