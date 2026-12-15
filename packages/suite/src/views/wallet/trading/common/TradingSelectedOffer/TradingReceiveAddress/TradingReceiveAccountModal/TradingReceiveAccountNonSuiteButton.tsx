import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useReceiveAddressModalControls } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/useReceiveAddressModalControls';

type TradingReceiveAccountNonSuiteButtonProps = {
    deviceKey: DeviceKey | undefined;
};

export const TradingReceiveAccountNonSuiteButton = ({
    deviceKey,
}: TradingReceiveAccountNonSuiteButtonProps) => {
    const modalControls = useReceiveAddressModalControls();

    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));

    const onClick = () => {
        modalControls.open('customAddressModal');
    };

    return (
        <Button
            data-testid="@trading/receive-account-modal/use-external-account"
            intent="neutral"
            priority="secondary"
            isDisabled={isDiscoveryRunning}
            onClick={onClick}
        >
            <Translation id="TR_TRADING_RECEIVE_USE_EXTERNAL_ACCOUNT" />
        </Button>
    );
};
