import { ERRORS } from '@trezor/connect-common/src/constants';
import type { MessagesSchema } from '@trezor/protobuf';
import { isArrayMember } from '@trezor/utils';

import { type OnDeviceCall, stripAbsent } from './warddClient';
import type { DeviceCommands } from '../device/DeviceCommands';
import type { RelayContext } from '../device/DeviceCurrentSession';

/**
 * What wardd may send while it syncs the session before a payment: a sync's messages
 * (`RELAY_DEVICE_CALLS`) but `WardRollForward`. A roll-forward asks the user to approve WARD
 * history on the device, which does not belong in a payment: if wardd needs one, the sync fails and
 * the payment goes on without the contact's name.
 */
export const SIGNING_SYNC_MESSAGES = [
    'WardSync',
    'WardVerifyChain',
    'WardCatchUp',
    'WardChainLinkAck',
] as const satisfies readonly MessagesSchema.MessageKey[];

/**
 * The device as wardd sees it during one wardd call, `relay`: each message goes on the session
 * through `relayCall`, which refuses what that call may not send (`RELAY_DEVICE_CALLS`). A refusal,
 * like a device `Failure`, throws from the session; it is the conversation's to see, so it goes
 * back to wardd as a `Failure` rather than ending the call here, and wardd reports it as
 * `device_failure`. `allowed` narrows the call further; a message off it is refused the same way,
 * without reaching the session.
 */
export const createRelayDevice =
    (
        cmd: ReturnType<typeof DeviceCommands>,
        relay: RelayContext,
        allowed?: readonly MessagesSchema.MessageKey[],
    ): OnDeviceCall =>
    async ({ name, message }) => {
        if (allowed && !isArrayMember(name, allowed)) {
            return {
                name: 'Failure',
                message: {
                    code: 'Method_InvalidParameter',
                    message: `a relay may not send ${name} during ${relay.method}`,
                },
            };
        }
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
