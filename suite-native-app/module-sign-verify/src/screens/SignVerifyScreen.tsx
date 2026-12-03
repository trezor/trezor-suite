import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type SignVerifyPage } from '@suite-common/sign-verify';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { AccountScreenHeaderContent } from '@suite-native/accounts';
import { Box, VStack } from '@suite-native/atoms';
import {
    type RootStackParamList,
    type RootStackRoutes,
    Screen,
    ScreenHeader,
    type StackProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectGetSignVerify } from '@trezor/network-module-suite-native-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SignVerifyTabs } from '../SignVerifyTabs';

// The inactive page stays mounted, so switching tabs keeps what each form holds.
const pageStyle = prepareNativeStyle<{ isActive: boolean }>((_, { isActive }) => ({
    display: isActive ? 'flex' : 'none',
}));

export const SignVerifyScreen = ({
    route,
}: StackProps<RootStackParamList, RootStackRoutes.SignVerify>) => {
    const { accountKey } = route.params;
    const { getSignVerify } = useServices(injectGetSignVerify);
    const { applyStyle } = useNativeStyles();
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

    return (
        <Screen
            header={
                <ScreenHeader
                    closeActionType="close"
                    customContent={<AccountScreenHeaderContent account={account} />}
                />
            }
        >
            <VStack spacing="sp16">
                <SignVerifyTabs
                    page={page}
                    hasVerify={Verify !== undefined}
                    onPageChange={setPage}
                />
                <Box style={applyStyle(pageStyle, { isActive: page === 'sign' })}>
                    <Sign networkSymbol={account.symbol} account={account} />
                </Box>
                {Verify && (
                    <Box style={applyStyle(pageStyle, { isActive: page === 'verify' })}>
                        <Verify networkSymbol={account.symbol} account={account} />
                    </Box>
                )}
            </VStack>
        </Screen>
    );
};
