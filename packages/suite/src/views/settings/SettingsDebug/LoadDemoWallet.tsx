import { useState } from 'react';

import { gotoThunk } from '@suite/router';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { importLoadDemoWalletThunk } from '#src/support/demoWallet/importLoadDemoWalletThunk';

export const LoadDemoWallet = () => {
    const [isLoading, setIsLoading] = useState(false);
    const { dispatch } = useServices(injectDispatch);

    const handleClick = () => {
        setIsLoading(true);

        importLoadDemoWalletThunk()
            .then(loadDemoWalletThunk => dispatch(loadDemoWalletThunk()).unwrap())
            .then(() => dispatch(gotoThunk({ routeName: 'suite-index' })))
            .catch((error: unknown) =>
                dispatch(notificationsActions.addToast({ type: 'error', error: String(error) })),
            )
            .finally(() => setIsLoading(false));
    };

    return (
        <SectionItem
            data-testid="@settings/debug/load-demo-wallet"
            title="Load demo wallet"
            description="Replaces the wallets with a demo wallet that holds every kind of transaction. No Trezor is needed and nothing is saved: reloading the app brings your wallets back."
            actions={
                <SectionItem.Button onClick={handleClick} isLoading={isLoading}>
                    Load demo wallet
                </SectionItem.Button>
            }
        />
    );
};
