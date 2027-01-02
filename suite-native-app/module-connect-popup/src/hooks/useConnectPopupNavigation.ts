import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import * as Linking from 'expo-linking';

import { connectPopupDeeplinkThunk, selectConnectPopupCall } from '@suite-common/connect-popup';
import { selectPendingProposal, walletConnectPairThunk } from '@suite-common/walletconnect';
import { isDevelopOrDebugEnv } from '@suite-native/config';
import {
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProp = StackToStackCompositeNavigationProps<
    RootStackParamList,
    RootStackRoutes.ConnectPopup,
    RootStackParamList
>;

const isConnectPopupUrl = (url: string): boolean => {
    if (isDevelopOrDebugEnv()) {
        if (url.startsWith('trezorsuite://connect')) return true;
        if (/^https:\/\/dev\.suite\.sldev\.cz\/connect\/(.*)\/deeplink(.*)$/g.test(url))
            return true;
    }
    if (/^https:\/\/connect\.trezor\.io\/\d+\/deeplink(.*)$/.test(url)) return true;

    return false;
};

const isWalletConnectUrl = (url: string): boolean =>
    url.startsWith('trezorsuite://walletconnect') ||
    /^https:\/\/connect\.trezor\.io\/\d+\/deeplink\/wc/.test(url);

// TODO: will be necessary to handle if device is not connected/unlocked so we probably want to wait until user unlock device
// we already have some modals like biometrics or coin enabled which are waiting for device to be connected
export const useConnectPopupNavigation = () => {
    const navigation = useNavigation<NavigationProp>();
    const { dispatch } = useServices(injectDispatch);
    const connectPopupCall = useSelector(selectConnectPopupCall);
    const walletConnectProposal = useSelector(selectPendingProposal);
    const lastProposalId = useRef<number | null>(null);

    // Handle deeplink
    const url = Linking.useURL();

    useEffect(() => {
        if (url && isWalletConnectUrl(url)) {
            try {
                const parsedUrl = new URL(url);
                const wcUri = parsedUrl?.searchParams?.get('uri');
                if (wcUri) dispatch(walletConnectPairThunk({ uri: wcUri }));
            } catch {
                // Malformed url, ignore
            }
        } else if (url && isConnectPopupUrl(url)) {
            dispatch(connectPopupDeeplinkThunk({ url }));
        }
    }, [url, dispatch]);

    useEffect(() => {
        if (connectPopupCall?.state === 'deeplink-callback') {
            // Note: we intentionally don't use canOpenURL here.
            // It would require us to add all possible schemes of 3rd party apps to the Info.plist
            Linking.openURL(connectPopupCall.callbackUrl).catch(error => {
                // Sanitize error message to prevent sensitive URL query parameters from being sent to Sentry.
                throw error instanceof Error
                    ? new Error(error.message.replace(/response=[^&:' ]*/, 'response=[redacted]'))
                    : error;
            });
        } else if (connectPopupCall && connectPopupCall.state !== 'finished') {
            // A finished call has nothing to show and its screen may be closing already, so
            // navigating here would open the screen again.
            navigation.navigate(RootStackRoutes.ConnectPopup);
        }
    }, [connectPopupCall, navigation]);
    useEffect(() => {
        if (
            walletConnectProposal &&
            !walletConnectProposal.expired &&
            walletConnectProposal.eventId !== lastProposalId.current
        ) {
            lastProposalId.current = walletConnectProposal.eventId;
            navigation.navigate(RootStackRoutes.WalletConnectSessionPopup);
        }
    }, [walletConnectProposal, navigation]);
};
