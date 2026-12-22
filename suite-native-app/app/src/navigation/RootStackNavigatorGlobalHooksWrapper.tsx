import { type ReactNode, useContext } from 'react';

import { type NavigationState } from '@react-navigation/native';

import { IsNavigationReadyContext, type RootStackParamList } from '@suite-native/navigation';

import { NavigatorSideBar } from './NavigatorSideBar';
import { useGlobalHooks } from '../hooks/useGlobalHooks';

const GlobalHooksWrapper = () => {
    useGlobalHooks();

    return null;
};

type NavigatorLayoutWithGlobalHooksProps = {
    children: ReactNode;
    state: NavigationState<RootStackParamList>;
};

export const NavigatorLayoutWithGlobalHooks = ({
    children,
    state,
}: NavigatorLayoutWithGlobalHooksProps) => {
    const isNavigationReady = useContext(IsNavigationReadyContext);

    return (
        <>
            {/* If the navigation is not ready, we don't want to mount the global hooks yet, since they are relying on the navigation. */}
            {isNavigationReady && <GlobalHooksWrapper />}
            <NavigatorSideBar state={state}>{children}</NavigatorSideBar>
        </>
    );
};
