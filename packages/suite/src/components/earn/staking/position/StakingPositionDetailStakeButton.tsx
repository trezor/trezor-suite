import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Button, Tooltip } from '@trezor/components';
import { PlusIcon } from '@trezor/icons';

type StakingPositionDetailStakeButtonProps = {
    hasStaked: boolean;
    isDisabled: boolean;
    tooltipContent: ReactNode;
    onClick: () => void;
    width?: '100%';
};

export const StakingPositionDetailStakeButton = ({
    hasStaked,
    isDisabled,
    tooltipContent,
    onClick,
    width,
}: StakingPositionDetailStakeButtonProps) => (
    <Tooltip content={tooltipContent} width={width}>
        <Button
            intent="brand"
            priority="primary"
            size="large"
            iconLeft={PlusIcon}
            width={width}
            onClick={onClick}
            isDisabled={isDisabled}
            data-testid="@earn/staking-position/stake-button"
        >
            <Translation
                id={
                    hasStaked
                        ? 'TR_EARN_STAKING_DETAIL_STAKE_MORE'
                        : 'TR_EARN_STAKING_DETAIL_STAKE_NOW'
                }
            />
        </Button>
    </Tooltip>
);
