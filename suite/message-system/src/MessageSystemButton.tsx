import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import { resolveMessageContent } from '@suite-common/message-system';
import { type Message } from '@suite-common/suite-types';
import { Banner, type ButtonProps } from '@trezor/components';

import { useMessageCtaHandler } from './useMessageCtaHandler';

type MessageSystemButtonProps = {
    cta?: Message['cta'];
    id?: Message['id'];
} & Pick<ButtonProps, 'iconLeft' | 'iconRight' | 'size' | 'intent'>;

export const MessageSystemButton = ({ cta, id, ...props }: MessageSystemButtonProps) => {
    const language = useSelector(selectLanguage);
    const handleClick = useMessageCtaHandler(cta);

    if (!cta) return null;

    const resolvedLabel = resolveMessageContent(cta.label, language) || cta.label.en;

    return (
        <Banner.Button
            onClick={handleClick}
            priority="primary"
            {...(id ? { 'data-testid': `@message-system/${id}/cta` } : {})}
            {...props}
        >
            {resolvedLabel}
        </Banner.Button>
    );
};
