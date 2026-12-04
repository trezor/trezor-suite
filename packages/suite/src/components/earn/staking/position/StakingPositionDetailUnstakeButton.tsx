import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Button, Tooltip } from '@trezor/components';

type StakingPositionDetailUnstakeButtonProps = {
    isDisabled: boolean;
    tooltipContent: ReactNode;
    onClick: () => void;
    width?: '100%';
};

export const StakingPositionDetailUnstakeButton = ({
    isDisabled,
    tooltipContent,
    onClick,
    width,
}: StakingPositionDetailUnstakeButtonProps) => (
    <Tooltip content={tooltipContent} width={width}>
        <Button
            intent="brand"
            priority="secondary"
            size="large"
            width={width}
            onClick={onClick}
            isDisabled={isDisabled}
            data-testid="@earn/staking-position/unstake-button"
        >
            <Translation id="TR_EARN_STAKING_DETAIL_UNSTAKE" />
        </Button>
    </Tooltip>
);
