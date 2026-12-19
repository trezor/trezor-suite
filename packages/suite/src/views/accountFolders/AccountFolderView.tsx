import { useEffect } from 'react';

import { gotoThunk } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AccountFolderActions } from './AccountFolderActions';
import { AccountFolderDetail } from './detail/AccountFolderDetail';
import { useCurrentAccountFolder } from './useCurrentAccountFolder';

export const AccountFolderView = () => {
    const folder = useCurrentAccountFolder();
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (!folder) {
            dispatch(gotoThunk({ routeName: 'suite-index', replace: true }));
        }
    }, [dispatch, folder]);

    return folder ? (
        <AccountFolderDetail
            key={folder.id}
            folder={folder}
            actions={<AccountFolderActions folder={folder} />}
        />
    ) : null;
};
