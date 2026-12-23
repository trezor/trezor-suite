import { type ReactNode } from 'react';

import { useTranslation } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { IconButton, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { copyToClipboard } from '@trezor/dom-utils';
import { CopyIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

type DetailRowProps = {
    label: ReactNode;
    children: ReactNode;
    /** Adds a copy button for this text, such as an address or a transaction ID. */
    copyValue?: string;
    'data-testid'?: string;
};

/**
 * A label and its value. Long values such as addresses are shown in full and wrap, because a
 * shortened address cannot be checked.
 */
export const DetailRow = ({
    label,
    children,
    copyValue,
    'data-testid': dataTest,
}: DetailRowProps) => {
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);

    const handleCopy = () => {
        if (copyValue === undefined) {
            return;
        }

        copyToClipboard(copyValue);
        dispatch(notificationsActions.addToast({ type: 'copy-to-clipboard' }));
    };

    return (
        <Row gap={12} alignItems="flex-start" justifyContent="space-between" data-testid={dataTest}>
            <Text typographyStyle="body-sm" color="contentSecondary" flex="0 0 96px">
                {label}
            </Text>
            <Row gap={4} alignItems="flex-start" flex="1" minWidth={0} justifyContent="flex-end">
                <Text
                    as="div"
                    typographyStyle="body-sm"
                    align="end"
                    overflowWrap="anywhere"
                    minWidth={0}
                >
                    {children}
                </Text>
                {copyValue !== undefined && (
                    <IconButton
                        icon={CopyIcon}
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        aria-label={translationString('TR_NS_COPY')}
                        tooltip={{ content: translationString('TR_NS_COPY') }}
                        onClick={handleCopy}
                    />
                )}
            </Row>
        </Row>
    );
};
