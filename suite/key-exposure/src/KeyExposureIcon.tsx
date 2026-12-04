import { type ReactNode } from 'react';

import { type KeyExposure } from '@suite-common/key-exposure';
import { Icon, IconButton, TOOLTIP_DELAY_NORMAL, Tooltip } from '@trezor/components';
import { KeyIcon } from '@trezor/icons';

// On a taproot account every funded address is key-visible and nothing within the account can
// change that, so the icon stays neutral there and `warning` is kept for what the user can act on.
const INTENTS = {
    'spent-from': 'warning',
    'key-visible': 'neutral',
} as const satisfies Record<KeyExposure, 'warning' | 'neutral'>;

type KeyExposureIconProps = {
    exposure: KeyExposure;
    tooltip: ReactNode;
    ariaLabel: string;
    /** Makes the icon a button; leave it out where a button would nest inside another one. */
    onClick?: () => void;
    'data-testid'?: string;
};

export const KeyExposureIcon = ({
    exposure,
    tooltip,
    ariaLabel,
    onClick,
    'data-testid': dataTestId,
}: KeyExposureIconProps) => {
    const intent = INTENTS[exposure];

    if (onClick) {
        return (
            <IconButton
                icon={KeyIcon}
                size="small"
                intent={intent}
                priority="secondary"
                tooltip={{ content: tooltip }}
                aria-label={ariaLabel}
                onClick={event => {
                    event.stopPropagation();
                    onClick();
                }}
                data-testid={dataTestId}
            />
        );
    }

    return (
        <Tooltip content={tooltip} delayShow={TOOLTIP_DELAY_NORMAL}>
            <div role="img" aria-label={ariaLabel} data-testid={dataTestId}>
                <Icon as={KeyIcon} size={16} intent={intent} />
            </div>
        </Tooltip>
    );
};
