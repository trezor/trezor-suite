import { useTranslation } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { IconButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { copyToClipboard } from '@trezor/dom-utils';
import { CopyIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

type CopyButtonProps = {
    value: string;
    'data-testid'?: string;
};

/** Copies a value and confirms it with Suite's "Copied" toast. The value itself is never logged. */
export const CopyButton = ({ value, 'data-testid': dataTest }: CopyButtonProps) => {
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);

    const handleClick = async () => {
        const result = await copyToClipboard(value);

        if (result === true) {
            dispatch(notificationsActions.addToast({ type: 'copy-to-clipboard' }));
        }
    };

    return (
        <IconButton
            icon={CopyIcon}
            size="small"
            intent="neutral"
            priority="secondary"
            aria-label={translationString('TR_NS_COPY')}
            tooltip={{ content: translationString('TR_NS_COPY') }}
            onClick={handleClick}
            data-testid={dataTest}
        />
    );
};
