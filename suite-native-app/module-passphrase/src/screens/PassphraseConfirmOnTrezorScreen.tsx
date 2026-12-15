import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Screen } from '@suite-native/navigation';
import {
    PassphraseConfirmOnTrezorScreenContent,
    PassphraseScreenHeader,
} from '@suite-native/passphrase';

export const PassphraseConfirmOnTrezorScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <Screen header={<PassphraseScreenHeader deviceKey={selectedDeviceKey} />}>
            <PassphraseConfirmOnTrezorScreenContent />
        </Screen>
    );
};
