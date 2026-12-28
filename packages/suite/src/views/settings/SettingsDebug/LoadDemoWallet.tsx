import { useState } from 'react';

import { gotoThunk } from '@suite/router';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { importLoadDemoWalletThunk } from '#src/support/demoWallet/importLoadDemoWalletThunk';

type DemoWalletSize = 'standard' | 'large';

export const LoadDemoWallet = () => {
    const [loadingSize, setLoadingSize] = useState<DemoWalletSize | null>(null);
    const { dispatch } = useServices(injectDispatch);

    const load = (size: DemoWalletSize) => {
        setLoadingSize(size);

        importLoadDemoWalletThunk()
            .then(loadDemoWalletThunk => dispatch(loadDemoWalletThunk({ size })).unwrap())
            .then(() => dispatch(gotoThunk({ routeName: 'suite-index' })))
            .catch((error: unknown) =>
                dispatch(notificationsActions.addToast({ type: 'error', error: String(error) })),
            )
            .finally(() => setLoadingSize(null));
    };

    return (
        <>
            <SectionItem
                data-testid="@settings/debug/load-demo-wallet"
                title="Load demo wallet"
                description="Replaces the wallets with a demo wallet that holds every kind of transaction. No Trezor is needed and nothing is saved: reloading the app brings your wallets back."
                actions={
                    <SectionItem.Button
                        onClick={() => load('standard')}
                        isLoading={loadingSize === 'standard'}
                        isDisabled={loadingSize === 'large'}
                    >
                        Load demo wallet
                    </SectionItem.Button>
                }
            />
            <SectionItem
                data-testid="@settings/debug/load-large-demo-wallet"
                title="Load large demo wallet"
                description="Replaces the wallets with a made-up wallet of 20 account numbers on 10 networks, over 100 assets in each and a few thousand transactions, for seeing how the app holds up. Its tokens have no prices. Nothing is saved."
                actions={
                    <SectionItem.Button
                        onClick={() => load('large')}
                        isLoading={loadingSize === 'large'}
                        isDisabled={loadingSize === 'standard'}
                    >
                        Load large demo wallet
                    </SectionItem.Button>
                }
            />
        </>
    );
};
