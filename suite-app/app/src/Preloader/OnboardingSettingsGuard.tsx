import { type PropsWithChildren, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { gotoThunk, selectCanNavigate, selectRouteName } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { selectIsOnboardingSettingsRestricted } from '@trezor/suite';

// Browser history can reopen a hidden tab, and turning off debug mode can
// hide the tab the user is still viewing.
export const OnboardingSettingsGuard = ({ children }: PropsWithChildren) => {
    const routeName = useSelector(selectRouteName);
    const isRestricted = useSelector(selectIsOnboardingSettingsRestricted);
    const canNavigate = useSelector(selectCanNavigate);
    const { dispatch } = useServices(injectDispatch);

    const shouldRedirect =
        isRestricted && routeName !== 'settings-index' && routeName !== 'settings-coins';

    useEffect(() => {
        if (shouldRedirect && canNavigate) {
            dispatch(gotoThunk({ routeName: 'settings-index', replace: true }));
        }
    }, [canNavigate, dispatch, shouldRedirect]);

    return shouldRedirect ? null : children;
};
