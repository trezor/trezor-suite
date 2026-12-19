import { Translation } from '@suite/intl';
import { selectAllAccountsToList, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Box, Button, Column, Divider, Row, Skeleton } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { CollapsedSidebarOnly } from '#src/components/suite/layouts/SuiteLayout/Sidebar/CollapsedSidebarOnly';
import { ExpandedSidebarOnly } from '#src/components/suite/layouts/SuiteLayout/Sidebar/ExpandedSidebarOnly';
import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectAccountFolders } from '#src/reducers/wallet/accountFolders';

import { AccountFilter } from './AccountFilter';
import { AccountSearchBox } from './AccountSearchBox';
import { type AccountVisibility } from './AccountsMenu';
import { ManageAccountsButton } from './ManageAccountsButton';

type AccountsMenuHeaderProps = {
    visibility: AccountVisibility;
    setVisibility: (visibility: AccountVisibility) => void;
    isListCollapsed: boolean;
    setIsListCollapsed: (collapsed: boolean) => void;
};

export const AccountsMenuHeader = ({
    visibility,
    setVisibility,
    isListCollapsed,
    setIsListCollapsed,
}: AccountsMenuHeaderProps) => {
    const accounts = useSelector(selectAllAccountsToList);
    const folders = useSelector(selectAccountFolders);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { setCoinFilter, setSearchString } = useAccountSearch();

    const collapseList = () => {
        setIsListCollapsed(true);
        setVisibility('all');
        setCoinFilter([]);
        setSearchString(undefined);
    };

    const hasAccounts = accounts.length > 0;
    const canManage = hasAccounts || folders.length > 0;

    if (!canManage && !isDiscoveryRunning) return null;

    return (
        <>
            <Divider margin={{ top: 0, bottom: 12 }} color="surfaceBorderSunken" />
            <Box margin={{ horizontal: 8 }}>
                <ExpandedSidebarOnly>
                    {isDiscoveryRunning ? (
                        <Skeleton animate width="100%" height={20} margin={{ left: 4 }} />
                    ) : (
                        <Row gap={4}>
                            {isListCollapsed ? (
                                <Button
                                    flex="1"
                                    size="small"
                                    intent="neutral"
                                    priority="secondary"
                                    iconLeft={CaretRightIcon}
                                    onClick={() => setIsListCollapsed(false)}
                                    data-testid="@account-menu/show-accounts"
                                >
                                    <Translation id="TR_SHOW_ACCOUNTS" />
                                </Button>
                            ) : (
                                hasAccounts && (
                                    <>
                                        <AccountSearchBox />
                                        <AccountFilter
                                            visibility={visibility}
                                            setVisibility={setVisibility}
                                            onCollapse={collapseList}
                                        />
                                    </>
                                )
                            )}
                            {canManage && <ManageAccountsButton />}
                        </Row>
                    )}
                </ExpandedSidebarOnly>
                <CollapsedSidebarOnly>
                    <Column alignItems="center" margin={{ bottom: 12 }}>
                        {canManage && <ManageAccountsButton />}
                    </Column>
                </CollapsedSidebarOnly>
            </Box>
        </>
    );
};
