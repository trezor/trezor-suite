import { Translation, useTranslation } from '@suite/intl';
import { selectHasActiveModal } from '@suite/modal';
import { gotoThunk, selectRouteName, selectRouterHash } from '@suite/router';
import { selectAllSuccessfulAccountsToList } from '@suite-common/wallet-core';
import { Badge, Column, IconButton, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { FadersHorizontalIcon, XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import {
    dismissAccountFoldersTipThunk,
    selectAccountFoldersTipSeen,
    selectHiddenAccountKeys,
} from '#src/reducers/wallet/accountFolders';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

export const ManageAccountsButton = () => {
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const accounts = useSelector(selectAllSuccessfulAccountsToList);
    const hiddenKeys = useSelector(selectHiddenAccountKeys);
    const hasSeenTip = useSelector(selectAccountFoldersTipSeen);
    const route = useSelector(selectRouteName);
    const hash = useSelector(selectRouterHash);
    const hasModal = useSelector(selectHasActiveModal);
    const { isSidebarCollapsed } = useResponsiveContext();
    const hidden = new Set(hiddenKeys);
    const visible = accounts.filter(account => !hidden.has(account.key));
    const hasMultipleAccounts =
        new Set(visible.map(account => account.symbol)).size < visible.length;
    const showTip =
        !hasSeenTip &&
        hasMultipleAccounts &&
        !isSidebarCollapsed &&
        !hasModal &&
        !hash &&
        route === 'suite-index';
    const isManaging = route === 'suite-manage-accounts';
    const dismiss = () => dispatch(dismissAccountFoldersTipThunk());

    const open = () => {
        if (showTip) dismiss();
        dispatch(gotoThunk({ routeName: isManaging ? 'suite-index' : 'suite-manage-accounts' }));
    };

    return (
        <Tooltip
            placement={showTip ? 'right-start' : 'right'}
            isOpen={showTip ? true : undefined}
            tooltipMaxWidth={250}
            content={
                showTip ? (
                    <Column gap={4} padding={4} data-testid="@account-menu/folder-tip">
                        <Row gap={8}>
                            <Text typographyStyle="body-sm-strong">
                                <Translation id="TR_MANAGE_ACCOUNTS" />
                            </Text>
                            <Badge intent="brand" size="small">
                                <Translation id="TR_NEW" />
                            </Badge>
                            <IconButton
                                margin={{ left: 'auto' }}
                                size="small"
                                icon={XIcon}
                                tooltip={{ content: <Translation id="TR_CLOSE" /> }}
                                intent="neutral"
                                priority="secondary"
                                aria-label={translationString('TR_CLOSE')}
                                onClick={dismiss}
                                data-testid="@account-menu/dismiss-folder-tip"
                            />
                        </Row>
                        <Translation id="TR_ACCOUNT_FOLDERS_TIP" />
                    </Column>
                ) : (
                    <Translation id="TR_MANAGE_ACCOUNTS" />
                )
            }
        >
            <IconButton
                icon={FadersHorizontalIcon}
                intent={isManaging ? 'brand' : 'neutral'}
                priority="secondary"
                tooltip={{ content: null }}
                aria-label={translationString('TR_MANAGE_ACCOUNTS')}
                onClick={open}
                data-testid="@account-menu/manage-accounts"
            />
        </Tooltip>
    );
};
