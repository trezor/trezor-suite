import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import {
    type ContextDomain,
    messageSystemActions,
    selectContextMessageContent,
} from '@suite-common/message-system';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import type { MessageSystemSuiteWithTorRootState } from './messageSystemRootState';
import { useMessageCtaHandler } from './useMessageCtaHandler';

type ContextMessageProps = {
    context: ContextDomain | readonly ContextDomain[];
};

export const ContextMessage = ({ context }: ContextMessageProps) => {
    const language = useSelector(selectLanguage);
    const message = useSelector((state: MessageSystemSuiteWithTorRootState) =>
        selectContextMessageContent(state, context, language),
    );
    const { dispatch } = useServices(injectDispatch);
    const handleCtaClick = useMessageCtaHandler(message?.cta);

    const dismissalConfig = useMemo(() => {
        if (!message?.dismissible) return undefined;

        return {
            onClick: () =>
                dispatch(
                    messageSystemActions.dismissMessage({ id: message.id, category: 'context' }),
                ),
            'data-testid': `@message-system/${message.id}/dismiss`,
        };
    }, [message, dispatch]);

    if (!message) return null;

    return (
        <Banner
            intent={message.variant}
            rightContent={
                <>
                    {message.cta && (
                        <Banner.Button
                            onClick={handleCtaClick}
                            data-testid={`@message-system/${message.id}/cta`}
                        >
                            {message.cta.label}
                        </Banner.Button>
                    )}
                    {dismissalConfig && (
                        <Banner.IconButton
                            icon={XIcon}
                            onClick={dismissalConfig.onClick}
                            priority="secondary"
                            data-testid={dismissalConfig['data-testid']}
                            tooltip={{ content: <Translation id="TR_DISMISS" /> }}
                        />
                    )}
                </>
            }
            description={message.content}
        />
    );
};
