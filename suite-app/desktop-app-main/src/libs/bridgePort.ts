import { isCodesignBuild } from '@trezor/env-utils';

import { getSwitchValue, hasSwitch } from './process-switches';

export const DEFAULT_BRIDGE_PORT = 21328;

const PORT_PATTERN = /^\d{1,5}$/;
const MAX_PORT = 65535;

/**
 * The port of the bundled bridge, which Connect's `BridgeTransport` talks to.
 * `--bridge-port=<port>` moves both off 21328, so a test harness can run the app next to another
 * bridge on 21328 (trezor-user-env publishes one). It needs the automation tools gate: never in a
 * codesigned build, and only together with `--automation-tools`.
 */
export const getBridgePort = (): number => {
    if (isCodesignBuild() || !hasSwitch('automation-tools')) {
        return DEFAULT_BRIDGE_PORT;
    }

    const value = getSwitchValue('bridge-port');
    if (!PORT_PATTERN.test(value)) {
        return DEFAULT_BRIDGE_PORT;
    }

    const port = Number(value);

    return port >= 1 && port <= MAX_PORT ? port : DEFAULT_BRIDGE_PORT;
};

// One value for both the bundled bridge and Connect's `BridgeTransport`.
export const bridgePort = getBridgePort();
