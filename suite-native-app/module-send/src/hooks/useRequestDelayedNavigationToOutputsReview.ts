import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountsRootState, selectDeviceKeyByAccountKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    type RootStackParamList,
    type SendStackParamList,
    SendStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useWaitForButtonRequest } from '@suite-native/transaction-management';

type NavigationProps = StackToStackCompositeNavigationProps<
    SendStackParamList,
    SendStackRoutes.SendOutputs,
    RootStackParamList
>;

type UseRequestDelayedNavigationToOutputsReviewProps = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
};

export const useRequestDelayedNavigationToOutputsReview = ({
    accountKey,
    tokenContract,
}: UseRequestDelayedNavigationToOutputsReviewProps) => {
    const navigation = useNavigation<NavigationProps>();

    const navigateToOutputsReview = useCallback(() => {
        navigation.navigate(SendStackRoutes.SendOutputsReview, {
            accountKey,
            tokenContract,
        });
    }, [accountKey, navigation, tokenContract]);

    // The device of the account signs, so the review starts with its button request.
    const accountDeviceKey = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceKeyByAccountKey(state, accountKey),
    );

    return useWaitForButtonRequest(navigateToOutputsReview, accountDeviceKey);
};
