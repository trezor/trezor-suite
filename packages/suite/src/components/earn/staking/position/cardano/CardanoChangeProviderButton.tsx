import { Translation } from '@suite/intl';
import { Button, Tooltip } from '@trezor/components';

import { useCardanoProviderUpdate } from './useCardanoProviderUpdate';

// Takes the place of the stake button while the delegation should move to the offered provider.
export const CardanoChangeProviderButton = () => {
    const { isChangeDisabled, changeTooltipContent, onChangeProviderClick } =
        useCardanoProviderUpdate();

    return (
        <Tooltip content={changeTooltipContent} width="100%">
            <Button
                intent="brand"
                priority="primary"
                size="large"
                width="100%"
                onClick={onChangeProviderClick}
                isDisabled={isChangeDisabled}
                data-testid="@earn/staking-position/change-provider-button"
            >
                <Translation id="TR_EARN_STAKING_DETAIL_CHANGE_PROVIDER" />
            </Button>
        </Tooltip>
    );
};
