import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type SignVerifyPage } from '@suite-common/sign-verify';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { AccountDetailScreenHeaderContent } from '@suite-native/accounts';
import { VStack } from '@suite-native/atoms';
import {
    type RootStackParamList,
    type RootStackRoutes,
    Screen,
    ScreenHeader,
    type StackProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectGetSignVerify } from '@trezor/network-module-suite-native-types';

import { SignVerifyTabs } from '../SignVerifyTabs';

export const SignVerifyScreen = ({
    route,
}: StackProps<RootStackParamList, RootStackRoutes.SignVerify>) => {
    const { accountKey } = route.params;
    const { getSignVerify } = useServices(injectGetSignVerify);
    const [page, setPage] = useState<SignVerifyPage>('sign');

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    if (!account) {
        return null;
    }

    const signVerify = getSignVerify(account.symbol);

    if (signVerify === null) {
        return null;
    }

    const { Sign, Verify } = signVerify;
    const Form = page === 'verify' && Verify ? Verify : Sign;

    return (
        <Screen
            header={
                <ScreenHeader
                    closeActionType="close"
                    customContent={<AccountDetailScreenHeaderContent account={account} />}
                />
            }
        >
            <VStack spacing="sp16">
                <SignVerifyTabs
                    page={page}
                    hasVerify={Verify !== undefined}
                    onPageChange={setPage}
                />
                <Form networkSymbol={account.symbol} account={account} />
            </VStack>
        </Screen>
    );
};
