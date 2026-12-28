import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { useServices } from '@trezor/dependency-injection';
import { ArrowsClockwiseIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { TopBarButton } from './TopBarButton';
import { refreshBalancesThunk } from '../../refresh/refreshBalancesThunk';
import { selectIsRefreshing } from '../../state/northStarSlice';
import { useWalletStatus } from '../../status/useWalletStatus';

/** Asks for fresh balances and prices. The icon turns, and the button waits, until all is in. */
export const RefreshButton = () => {
    const isRefreshing = useSelector(selectIsRefreshing);
    const { isOffline } = useWalletStatus();
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);

    return (
        <TopBarButton
            label={translationString('TR_NS_REFRESH')}
            icon={ArrowsClockwiseIcon}
            isDisabled={isRefreshing}
            // Nothing can be asked for while offline, and saying so beats a button that fails.
            disabledReason={
                isOffline ? translationString('TR_NS_STATUS_REFRESH_OFFLINE') : undefined
            }
            isSpinning={isRefreshing}
            onClick={() => dispatch(refreshBalancesThunk())}
            data-testid="@north-star/top-bar/refresh"
        />
    );
};
