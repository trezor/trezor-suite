import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectIsAddingPassphraseWallet } from '@suite-common/wallet-core';

import { PassphraseModal } from '#src/components/suite/modals/ReduxModal/DeviceContextModal/PassphraseModal';
import { useSelector } from '#src/hooks/suite/useSelector';

export const AddPassphraseWalletFlow = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    // Mount the passphrase modal only for a discovery that adds a passphrase wallet with scoped
    // call ids, not for a standard or background discovery.
    const isActive = useSelector(state => selectIsAddingPassphraseWallet(state, selectedDeviceKey));

    if (!isActive || !device) return null;

    return <PassphraseModal device={device} />;
};
