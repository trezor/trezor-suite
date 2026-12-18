import { Translation } from '@suite/intl';
import { Button } from '@trezor/components';
import { PlusIcon } from '@trezor/icons';

type StakingPositionDetailBuyButtonProps = {
    onClick: () => void;
    width?: '100%';
};

export const StakingPositionDetailBuyButton = ({
    onClick,
    width,
}: StakingPositionDetailBuyButtonProps) => (
    <Button
        intent="neutral"
        priority="secondary"
        size="large"
        iconLeft={PlusIcon}
        width={width}
        onClick={onClick}
        data-testid="@earn/staking-position/buy-button"
    >
        <Translation id="TR_BUY" />
    </Button>
);
