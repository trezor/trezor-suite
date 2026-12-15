import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Screen } from '@suite-native/navigation';
import { PassphraseConfirmOnTrezorScreenContent } from '@suite-native/passphrase';

import { AuthorizeDeviceScreenHeader } from '../../components/AuthorizeDeviceScreenHeader';
import { useHandleNavigateToInitialScreenOnIdle } from '../../hooks/useHandleNavigateToInitialScreenOnIdle';

export const PassphraseConfirmOnTrezorScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useHandleNavigateToInitialScreenOnIdle(selectedDeviceKey);

    return (
        <Screen header={<AuthorizeDeviceScreenHeader />}>
            <PassphraseConfirmOnTrezorScreenContent />
        </Screen>
    );
};
