import { useTranslation } from '@suite/intl';
import { IconButton } from '@trezor/components';
import { CaretLeftIcon, CaretRightIcon } from '@trezor/icons';

import { useHistoryNavigation } from './useHistoryNavigation';

export const HistoryNavigationButtons = () => {
    const { translationString } = useTranslation();
    const { canGoBack, canGoForward, goBack, goForward } = useHistoryNavigation();

    const backLabel = translationString('TR_TOP_BAR_GO_BACK');
    const forwardLabel = translationString('TR_TOP_BAR_GO_FORWARD');

    return (
        <>
            <IconButton
                icon={CaretLeftIcon}
                size="small"
                priority="secondary"
                intent="neutral"
                aria-label={backLabel}
                tooltip={{ content: backLabel }}
                isDisabled={!canGoBack}
                onClick={goBack}
                data-testid="@top-bar/back"
            />
            <IconButton
                icon={CaretRightIcon}
                size="small"
                priority="secondary"
                intent="neutral"
                aria-label={forwardLabel}
                tooltip={{ content: forwardLabel }}
                isDisabled={!canGoForward}
                onClick={goForward}
                data-testid="@top-bar/forward"
            />
        </>
    );
};
