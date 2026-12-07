import styled from 'styled-components';

import { injectDesktopApi } from '@suite/desktop-app-api';
import { injectEnsureTransactionStore } from '@suite/transaction-store';
import { injectReloadApp } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectDesktopUserDataDirectory } from '#src/reducers/desktop/desktopReducer';

const UserDataLink = styled.span`
    cursor: pointer;

    &:hover {
        text-decoration: underline;
    }
`;

export const WipeData = () => {
    const userDataDir = useSelector(selectDesktopUserDataDirectory);
    const { desktopApi, reloadApp, dispatch, ensureTransactionStore } = useServices(
        injectReloadApp,
        injectDispatch,
        injectDesktopApi,
        injectEnsureTransactionStore,
    );

    const openUserDataDir = async () => {
        const result = await desktopApi.openUserDataDirectory();
        if (!result.success) {
            dispatch(notificationsActions.addToast({ type: 'error', error: result.error }));
        }
    };

    const clearUserData = async () => {
        // Closed and deleted first: its worker holds the database open while the folder is wiped.
        await ensureTransactionStore()
            .deleteDatabase()
            .catch(() => {});
        const result = await desktopApi.clearUserData();
        if (!result.success) {
            dispatch(notificationsActions.addToast({ type: 'error', error: result.error }));

            return;
        }
        reloadApp();
    };

    return (
        <SectionItem
            title="Wipe app data"
            description={
                <span>
                    Clicking this button restarts your application and wipes all your data including
                    locally saved labels. Your local folder is:{' '}
                    <UserDataLink onClick={openUserDataDir}>{userDataDir}</UserDataLink>
                </span>
            }
            actions={
                <SectionItem.Button intent="critical" onClick={clearUserData}>
                    Wipe data
                </SectionItem.Button>
            }
        />
    );
};
