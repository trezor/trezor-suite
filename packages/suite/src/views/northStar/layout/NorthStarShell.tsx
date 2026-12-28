import { type ReactNode, type RefObject, useRef } from 'react';

import styled from 'styled-components';

import { useResponsiveContextOnChange } from '#src/components/suite/layouts/SuiteLayout/useResponsiveContextOnChange';

import {
    NorthStarApp,
    NorthStarBody,
    NorthStarMain,
    NorthStarPanel,
} from './NorthStarLayoutStructure';
import { NorthStarPageScrollArea } from './NorthStarPageScrollArea';
import { TopBar } from './TopBar/TopBar';
import { PANEL_GAP } from './northStarLayoutConstants';
import { useNavigationHistoryTracker } from './useNavigationHistoryTracker';
import { FlowPickerHost } from '../actions/FlowPickerHost';
import { NewAccountDialogHost } from '../home/NewAccountDialogHost';
import { MigrationDialogHost } from '../migration/MigrationDialogHost';
import { MoveCompletionWatcher } from '../move/MoveCompletionWatcher';
import { MoveDialogHost } from '../move/MoveDialogHost';
import { useUploadPendingMultichainAccounts } from '../multichainAccounts/useUploadPendingMultichainAccounts';
import { SidePanelHost } from '../sidePanel/SidePanelHost';
import { WalletScopeWatcher } from '../status/WalletScopeWatcher';

const Panels = styled.div`
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    gap: ${PANEL_GAP}px;
`;

type NorthStarShellProps = {
    sidebar: ReactNode;
    banners: ReactNode;
    children: ReactNode;
    scrollRef: RefObject<HTMLDivElement | null>;
    'data-testid'?: string;
};

/**
 * The North Star frame: a top bar, the sidebar, and the page in a rounded panel that is the only
 * thing that scrolls. The side panel opens next to the page as a panel of its own.
 */
export const NorthStarShell = ({
    sidebar,
    banners,
    children,
    scrollRef,
    'data-testid': dataTest,
}: NorthStarShellProps) => {
    const mainRef = useRef<HTMLDivElement>(null);

    useResponsiveContextOnChange(mainRef);
    useNavigationHistoryTracker();
    useUploadPendingMultichainAccounts();

    return (
        <NorthStarApp>
            <TopBar />
            <NorthStarBody>
                {sidebar}
                <NorthStarMain>
                    {banners}
                    <Panels>
                        <NorthStarPanel ref={mainRef}>
                            <NorthStarPageScrollArea scrollRef={scrollRef} data-testid={dataTest}>
                                {children}
                            </NorthStarPageScrollArea>
                        </NorthStarPanel>
                        <SidePanelHost />
                    </Panels>
                </NorthStarMain>
            </NorthStarBody>
            <FlowPickerHost />
            <MoveDialogHost />
            <MoveCompletionWatcher />
            <NewAccountDialogHost />
            <MigrationDialogHost />
            <WalletScopeWatcher />
        </NorthStarApp>
    );
};
