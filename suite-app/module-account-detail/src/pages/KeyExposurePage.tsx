import { useEffect } from 'react';

import { selectFullSelectedAccount } from '@suite/account';
import { gotoThunk } from '@suite/router';
import { selectHasExperimentalFeature } from '@suite/settings';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { KeyExposureView, WalletLayout, useSelector } from '@trezor/suite';

export const KeyExposurePage = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const isKeyExposureEnabled = useSelector(
        selectHasExperimentalFeature('quantum-aware-coin-selection'),
    );

    const { dispatch } = useServices(injectDispatch);

    // The tab is hidden for these cases, but the route is still reachable by URL, by a bookmark,
    // or by switching accounts while it is open.
    useEffect(() => {
        if (
            selectedAccount.status === 'loaded' &&
            (!isKeyExposureEnabled || selectedAccount.account?.networkType !== 'bitcoin')
        ) {
            dispatch(gotoThunk({ routeName: 'wallet-index', preserveParams: true }));
        }
    }, [selectedAccount, isKeyExposureEnabled, dispatch]);

    const { account } = selectedAccount;

    if (selectedAccount.status !== 'loaded' || account == null) {
        return <WalletLayout title="TR_KEY_EXPOSURE_TITLE" account={selectedAccount} />;
    }

    return (
        <WalletLayout title="TR_KEY_EXPOSURE_TITLE" account={selectedAccount} isSubpage={false}>
            <KeyExposureView accountKey={account.key} />
        </WalletLayout>
    );
};
