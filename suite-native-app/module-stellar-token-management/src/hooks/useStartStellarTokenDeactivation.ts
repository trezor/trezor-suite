import { useState } from 'react';

import { type NavigationProp, useNavigation } from '@react-navigation/native';
import { isFulfilled } from '@reduxjs/toolkit';

import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { isZero } from '@suite-common/wallet-utils';
import { useAlert } from '@suite-native/alerts';
import { useTranslate } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    StellarManageTokenStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { composeStellarTrustlineFeesThunk } from '../thunks';

type StartStellarTokenDeactivationParams = {
    accountKey: AccountKey;
    tokenContract: TokenAddress;
    tokenBalance: string | null;
};

export const useStartStellarTokenDeactivation = () => {
    const navigation = useNavigation<NavigationProp<RootStackParamList>>();
    const { showAlert } = useAlert();
    const { translate } = useTranslate();
    const { dispatch } = useServices(injectDispatch);

    const [isComposingFees, setIsComposingFees] = useState(false);

    const startDeactivation = async ({
        accountKey,
        tokenContract,
        tokenBalance,
    }: StartStellarTokenDeactivationParams) => {
        if (!isZero(tokenBalance ?? '0')) {
            showAlert({
                title: translate('moduleStellarToken.deactivationFee.cantDeactivateTitle'),
                description: translate(
                    'moduleStellarToken.deactivationFee.cantDeactivateDescription',
                ),
                primaryButtonTitle: translate('generic.buttons.gotIt'),
            });

            return;
        }

        setIsComposingFees(true);
        try {
            const result = await dispatch(
                composeStellarTrustlineFeesThunk({ accountKey, tokenContract }),
            );

            if (isFulfilled(result)) {
                navigation.navigate(RootStackRoutes.StellarManageTokenStack, {
                    screen: StellarManageTokenStackRoutes.DeactivationFee,
                    params: { accountKey, tokenContract },
                });

                return;
            }

            showAlert({
                title: translate('moduleStellarToken.deactivationFee.deactivationFailed'),
                description: translate(
                    'moduleStellarToken.deactivationFee.deactivationFailedDescription',
                ),
                primaryButtonTitle: translate('generic.buttons.gotIt'),
            });
        } finally {
            setIsComposingFees(false);
        }
    };

    return { startDeactivation, isComposingFees };
};
