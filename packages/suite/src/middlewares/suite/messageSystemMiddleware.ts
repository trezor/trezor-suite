import { torActions } from '@suite/tor';
import { deviceActions } from '@suite-common/device';
import { geolocationActions } from '@suite-common/geolocation';
import { createMessageSystemMiddleware } from '@suite-common/message-system';
import { changeNetworks } from '@suite-common/wallet-core';
import { DEVICE, TRANSPORT } from '@trezor/connect';

import { selectMessageSystemValidationParams } from '#src/selectors/suite/selectMessageSystemValidationParams';

// actions which can affect message system messages
const actions: string[] = [
    deviceActions.selectDevice.type,
    torActions.setTorStatus.type,
    changeNetworks.type,
    TRANSPORT.START,
    DEVICE.CONNECT,
    geolocationActions.setCountryCode.type,
];

const messageSystemMiddleware = createMessageSystemMiddleware({
    affectsContext: action => actions.includes(action.type),
    selectOptions: selectMessageSystemValidationParams,
});

export default messageSystemMiddleware;
