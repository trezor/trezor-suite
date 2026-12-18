import { useTranslation } from '@suite/intl';
import { suiteSettingsActions } from '@suite/settings';
import { IconButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { SidebarSimpleIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_MIN_WIDTH, useResponsiveContext } from '@trezor/suite';

export const SidebarToggleButton = () => {
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);
    const {
        isSidebarCollapsed,
        forcedSidebarWidth,
        setForcedSidebarWidth,
        setSidebarWidth,
        setAutoCollapsed,
        setAutoCollapseSuppressed,
    } = useResponsiveContext();

    const label = translationString(
        isSidebarCollapsed ? 'TR_TOP_BAR_EXPAND_SIDEBAR' : 'TR_TOP_BAR_COLLAPSE_SIDEBAR',
    );

    const handleClick = () => {
        // The button wins over the automatic collapse of a narrow window until the window is
        // resized again.
        setAutoCollapseSuppressed(true);
        setAutoCollapsed(false);

        if (!isSidebarCollapsed) {
            setForcedSidebarWidth(SIDEBAR_MIN_WIDTH);

            return;
        }

        if (typeof forcedSidebarWidth === 'number') {
            setForcedSidebarWidth(undefined);

            return;
        }

        // The sidebar was dragged shut, so there is no wider width to go back to.
        setSidebarWidth(SIDEBAR_COLLAPSED_WIDTH);
        dispatch(suiteSettingsActions.setSidebarWidth(SIDEBAR_COLLAPSED_WIDTH));
    };

    return (
        <IconButton
            icon={SidebarSimpleIcon}
            size="small"
            priority="secondary"
            intent="neutral"
            aria-label={label}
            tooltip={{ content: label }}
            onClick={handleClick}
            data-testid="@top-bar/sidebar-toggle"
        />
    );
};
