import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Column, H3, Spinner } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { CardWithDevice } from '#src/views/suite/SwitchDevice/CardWithDevice';
import { SwitchDeviceModal } from '#src/views/suite/SwitchDevice/SwitchDeviceModal';

type DiscoveryLoaderProps = {
    deviceKey: DeviceKey | undefined;
};

export const DiscoveryLoader = ({ deviceKey }: DiscoveryLoaderProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    if (!device) return null;

    return (
        <SwitchDeviceModal data-testid="@discovery/loader">
            <CardWithDevice device={device}>
                <Column
                    justifyContent="center"
                    alignItems="center"
                    margin={{ top: 40, bottom: 24 }}
                >
                    <Spinner size={48} />
                    <H3 align="center" margin={{ top: 48 }}>
                        <Translation id="TR_COIN_DISCOVERY_LOADER_DESCRIPTION" />
                    </H3>
                </Column>
            </CardWithDevice>
        </SwitchDeviceModal>
    );
};
