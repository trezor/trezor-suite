import { type ReactNode, useContext } from 'react';

import { type NavigationState } from '@react-navigation/native';

import {
    IsNavigationReadyContext,
    type RootStackParamList,
    SideNavigationLayout,
} from '@suite-native/navigation';

import { useGlobalHooks } from '../hooks/useGlobalHooks';

const GlobalHooksWrapper = () => {
    useGlobalHooks();

    return null;
};

type NavigatorLayoutProps = {
    children: ReactNode;
    state: NavigationState<RootStackParamList>;
};

export const NavigatorLayoutWithGlobalHooks = ({ children, state }: NavigatorLayoutProps) => {
    const isNavigationReady = useContext(IsNavigationReadyContext);

    return (
        <>
            {/* If the navigation is not ready, we don't want to mount the global hooks yet, since they are relying on the navigation. */}
            {isNavigationReady && <GlobalHooksWrapper />}
            <SideNavigationLayout state={state}>{children}</SideNavigationLayout>
        </>
    );
};
