import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { goBackThunk } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { ArrowLeftIcon, ArrowRightIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { TopBarButton } from './TopBarButton';
import { selectCanGoBack, selectCanGoForward } from '../../state/northStarSlice';

export const HistoryButtons = () => {
    const canGoBack = useSelector(selectCanGoBack);
    const canGoForward = useSelector(selectCanGoForward);
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);

    return (
        <>
            <TopBarButton
                label={translationString('TR_NS_BACK')}
                icon={ArrowLeftIcon}
                isDisabled={!canGoBack}
                onClick={() => dispatch(goBackThunk({ fallback: { routeName: 'suite-index' } }))}
                data-testid="@north-star/top-bar/back"
            />
            <TopBarButton
                label={translationString('TR_NS_FORWARD')}
                icon={ArrowRightIcon}
                isDisabled={!canGoForward}
                onClick={() => window.history.forward()}
                data-testid="@north-star/top-bar/forward"
            />
        </>
    );
};
