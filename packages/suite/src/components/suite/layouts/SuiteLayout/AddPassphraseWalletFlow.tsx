import { selectSelectedDevice } from '@suite-common/device';
import { selectIsAddingPassphraseWallet } from '@suite-common/wallet-core';

import { PassphraseModal } from '#src/components/suite/modals/ReduxModal/DeviceContextModal/PassphraseModal';
import { useSelector } from '#src/hooks/suite/useSelector';

export const AddPassphraseWalletFlow = () => {
    const device = useSelector(selectSelectedDevice);
    // Mount the passphrase modal only for a discovery that adds a passphrase wallet with scoped
    // call ids, not for a standard or background discovery.
    const isActive = useSelector(selectIsAddingPassphraseWallet);

    if (!isActive || !device) return null;

    return <PassphraseModal device={device} />;
};
