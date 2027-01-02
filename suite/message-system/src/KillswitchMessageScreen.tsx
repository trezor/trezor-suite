import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import {
    messageSystemActions,
    resolveMessageContent,
    selectActiveKillswitchMessage,
} from '@suite-common/message-system';
import { injectReloadApp } from '@suite-common/suite-types';
import { Column, H2, Modal, Paragraph } from '@trezor/components';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useMessageCtaHandler } from './useMessageCtaHandler';

const APP_RESTART_DELAY_MILLISECONDS = 100;

export const KillswitchMessageScreen = () => {
    const language = useSelector(selectLanguage);
    const activeKillswitchMessage = useSelector(selectActiveKillswitchMessage);
    const { reloadApp, dispatch } = useServices(injectReloadApp, injectDispatch);
    const handleCtaClick = useMessageCtaHandler(activeKillswitchMessage?.cta);

    // Destroy Connect instance, to prevent any device or backend interaction on the background
    // Connect won't init if there is an active killswitch (see appInitThunks), but message system can be updated anytime later.
    useEffect(() => {
        if (activeKillswitchMessage) {
            TrezorConnect.dispose();
        }
    }, [activeKillswitchMessage]);

    if (!activeKillswitchMessage) return null;

    const {
        id: messageId,
        variant,
        headline,
        content,
        cta,
        dismissible: isDismissible,
    } = activeKillswitchMessage;

    const messageTitle = headline ? resolveMessageContent(headline, language) : null;
    const messageContent = resolveMessageContent(content, language);
    const ctaLabel = cta ? resolveMessageContent(cta.label, language) : null;

    const handleDismiss = () => {
        if (!isDismissible) return;
        dispatch(messageSystemActions.dismissMessage({ id: messageId, category: 'feature' }));

        // To reinitialize Connect, we need to restart whole Desktop App / refresh Web window.
        // Leave some time for DB persistence.
        setTimeout(() => {
            reloadApp();
        }, APP_RESTART_DELAY_MILLISECONDS);
    };

    return (
        <Modal
            intent={variant}
            bottomContent={
                <>
                    {ctaLabel && cta?.link && (
                        <Modal.Button onClick={handleCtaClick} size="large">
                            {ctaLabel}
                        </Modal.Button>
                    )}
                    {isDismissible && (
                        <Modal.Button
                            intent={variant}
                            priority="secondary"
                            onClick={handleDismiss}
                            size="large"
                        >
                            <Translation id="TR_DISMISS" />
                        </Modal.Button>
                    )}
                </>
            }
        >
            <Column gap={12}>
                <H2>{messageTitle ?? <Translation id="KILLSWITCH_SCREEN_DEFAULT_TITLE" />}</H2>
                <Paragraph intent={variant} priority="secondary">
                    {messageContent ?? <Translation id="KILLSWITCH_SCREEN_DEFAULT_CONTENT" />}
                </Paragraph>
            </Column>
        </Modal>
    );
};
