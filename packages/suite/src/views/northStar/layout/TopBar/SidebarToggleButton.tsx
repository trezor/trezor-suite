import { useTranslation } from '@suite/intl';
import { useServices } from '@trezor/dependency-injection';
import { SidebarSimpleIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { northStarActions } from '../../state/northStarSlice';
import { useIsNorthStarSidebarSlim } from '../useIsNorthStarSidebarSlim';
import { TopBarButton } from './TopBarButton';

export const SidebarToggleButton = () => {
    const isSlim = useIsNorthStarSidebarSlim();
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);

    return (
        <TopBarButton
            label={translationString(isSlim ? 'TR_NS_EXPAND_SIDEBAR' : 'TR_NS_SHRINK_SIDEBAR')}
            icon={SidebarSimpleIcon}
            onClick={() => dispatch(northStarActions.toggleSidebarSlim())}
            data-testid="@north-star/top-bar/sidebar-toggle"
        />
    );
};
