import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Button, Tooltip } from '@trezor/components';

type CardanoChangeProviderButtonProps = {
    isDisabled: boolean;
    tooltipContent: ReactNode | null;
    onClick: () => void;
};

// Takes the place of the stake button while the delegation should move to the offered provider.
export const CardanoChangeProviderButton = ({
    isDisabled,
    tooltipContent,
    onClick,
}: CardanoChangeProviderButtonProps) => (
    <Tooltip content={tooltipContent} width="100%">
        <Button
            intent="brand"
            priority="primary"
            size="large"
            width="100%"
            onClick={onClick}
            isDisabled={isDisabled}
            data-testid="@earn/staking-position/change-provider-button"
        >
            <Translation id="TR_EARN_STAKING_DETAIL_CHANGE_PROVIDER" />
        </Button>
    </Tooltip>
);
