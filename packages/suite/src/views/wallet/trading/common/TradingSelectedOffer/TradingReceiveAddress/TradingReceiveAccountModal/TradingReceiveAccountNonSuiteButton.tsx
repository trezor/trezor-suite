import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useReceiveAddressModalControls } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/useReceiveAddressModalControls';

export const TradingReceiveAccountNonSuiteButton = () => {
    const modalControls = useReceiveAddressModalControls();

    const isDiscoveryRunning = useSelector(state =>
        selectHasRunningDiscovery(state, selectSelectedDeviceKey(state)),
    );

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
