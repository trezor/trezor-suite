import { Translation } from '@suite/intl';
import { selectAllAccountsToList, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Box, Button, Column, Divider, Row, Skeleton } from '@trezor/components';
import { CaretRightIcon, XIcon } from '@trezor/icons';

import { CollapsedSidebarOnly } from '#src/components/suite/layouts/SuiteLayout/Sidebar/CollapsedSidebarOnly';
import { ExpandedSidebarOnly } from '#src/components/suite/layouts/SuiteLayout/Sidebar/ExpandedSidebarOnly';
import { useAccountSearch } from '#src/hooks/suite/useAccountSearch';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectAccountFolders } from '#src/reducers/wallet/accountFolders';

import { AccountFilter, type AccountVisibility } from './AccountFilter';
import { AccountSearchBox } from './AccountSearchBox';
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
    const { searchString, coinFilter, setCoinFilter, setSearchString } = useAccountSearch();

    const resetList = (collapsed: boolean) => {
        setIsListCollapsed(collapsed);
        setVisibility('all');
        if (collapsed && coinFilter.length) setCoinFilter([]);
        if (searchString) setSearchString(undefined);
    };

    const hasAccounts = accounts.length > 0;
    const canManage = hasAccounts || folders.length > 0;

    if (!canManage && !isDiscoveryRunning) return null;

    return (
        <>
            <Divider margin={0} color="surfaceBorderSunken" />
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
                                        <AccountSearchBox
                                            value={searchString}
                                            onChange={setSearchString}
                                            data-testid="@account-menu/search-input"
                                        />
                                        <AccountFilter
                                            visibility={visibility}
                                            setVisibility={setVisibility}
                                            onCollapse={() => resetList(true)}
                                        />
                                    </>
                                )
                            )}
                            {canManage && (
                                <ManageAccountsButton onManage={() => resetList(false)} />
                            )}
                        </Row>
                    )}
                    {!isDiscoveryRunning &&
                        !isListCollapsed &&
                        hasAccounts &&
                        visibility !== 'all' && (
                            <Row margin={{ top: 8 }}>
                                <Button
                                    size="small"
                                    intent="neutral"
                                    priority="secondary"
                                    iconRight={XIcon}
                                    onClick={() => setVisibility('all')}
                                    data-testid="@account-menu/clear-visibility"
                                >
                                    <Translation
                                        id={visibility === 'hidden' ? 'TR_HIDDEN' : 'TR_VISIBLE'}
                                    />
                                </Button>
                            </Row>
                        )}
                </ExpandedSidebarOnly>
                <CollapsedSidebarOnly>
                    <Column alignItems="center" margin={{ bottom: 12 }}>
                        {canManage && <ManageAccountsButton onManage={() => resetList(false)} />}
                    </Column>
                </CollapsedSidebarOnly>
            </Box>
        </>
    );
};
