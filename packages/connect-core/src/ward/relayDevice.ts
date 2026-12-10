import { ERRORS } from '@trezor/connect-common/src/constants';

import { type OnDeviceCall, stripAbsent } from './warddClient';
import type { DeviceCommands } from '../device/DeviceCommands';
import type { RelayContext } from '../device/DeviceCurrentSession';

/**
 * The device as wardd sees it during one wardd call, `relay`: each message goes on the session
 * through `relayCall`, which refuses what that call may not send (`RELAY_DEVICE_CALLS`). A refusal,
 * like a device `Failure`, throws from the session; it is the conversation's to see, so it goes
 * back to wardd as a `Failure` rather than ending the call here, and wardd reports it as
 * `device_failure`.
 */
export const createRelayDevice =
    (cmd: ReturnType<typeof DeviceCommands>, relay: RelayContext): OnDeviceCall =>
    async ({ name, message }) => {
        try {
            const res = await cmd.relayCall(name, stripAbsent(message), relay);

            // the relay's form, not the decoder's: see `stripAbsent`
            return { name: res.type, message: stripAbsent(res.message) };
        } catch (error) {
            if (error instanceof ERRORS.TrezorError) {
                return {
                    name: 'Failure',
                    message: { code: error.code, message: error.message },
                };
            }
            throw error;
        }
    };
