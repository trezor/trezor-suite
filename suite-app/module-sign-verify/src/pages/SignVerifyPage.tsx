import { useState } from 'react';

import { selectFullSelectedAccount } from '@suite/account';
import { useDevice } from '@suite/device';
import { toReadyDevice } from '@suite-common/device';
import { type SignVerifyPage as Page } from '@suite-common/sign-verify';
import { Card } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectGetSignVerify } from '@trezor/network-module-suite-types';
import {
    ConnectDeviceGenericPromo,
    WalletLayout,
    WalletSubpageHeading,
    useSelector,
} from '@trezor/suite';

import { SignVerifyTabs } from '../SignVerifyTabs';

export const SignVerifyPage = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { device } = useDevice();
    const { getSignVerify } = useServices(injectGetSignVerify);
    const [page, setPage] = useState<Page>('sign');

    const { account } = selectedAccount;

    if (account === undefined) {
        return null;
    }

    const signVerify = getSignVerify(account.symbol);

    if (signVerify === null) {
        return null;
    }

    const { Sign, Verify } = signVerify;
    const title = Verify ? 'TR_NAV_SIGN_VERIFY' : 'TR_SIGN_MESSAGE';
    // A network without Verify, as Cardano, keeps the Sign page even after another account had Verify open.
    const activePage = Verify ? page : 'sign';
    const Form = activePage === 'verify' && Verify ? Verify : Sign;
    const readyDevice = toReadyDevice(device);

    return (
        <WalletLayout title={title} isSubpage account={selectedAccount}>
            <WalletSubpageHeading title={title} />

            {readyDevice === undefined ? (
                <ConnectDeviceGenericPromo />
            ) : (
                <Card>
                    <SignVerifyTabs
                        page={activePage}
                        hasVerify={Verify !== undefined}
                        onPageChange={setPage}
                    />
                    <Form
                        key={account.key}
                        networkSymbol={account.symbol}
                        account={account}
                        device={readyDevice}
                    />
                </Card>
            )}
        </WalletLayout>
    );
};
