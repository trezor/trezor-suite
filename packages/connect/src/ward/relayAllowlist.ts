import { ERRORS } from '@trezor/connect-common/src/constants';
import type { WardRelay } from '@trezor/connect-common/src/types/api/ward/wardRelay';
import type { MessagesSchema } from '@trezor/protobuf';

import { type OnDeviceCall, stripAbsent } from './warddClient';
import type { DeviceCommands } from '../device/DeviceCommands';

type MessageKey = MessagesSchema.MessageKey;

/**
 * What wardd sends the device to bring it to the WM's head (`packages/wardd/src/host.ts`,
 * `syncInner` and what it calls). Without a WM a sync is a catch-up, so its messages are here too.
 * `WardRejoin` is not: it discards the device's changes above a fork, so only a caller that asked
 * for a rejoin lets it through.
 */
export const SYNC_MESSAGES = [
    'WardSync',
    'WardIngestAttestation',
    'WardRollForward',
    'WardReconcile',
    'WardVerifyChain',
    'WardCatchUp',
    'WardChainLinkAck',
] as const satisfies readonly MessageKey[];

/**
 * What wardd may send while it syncs the session before a payment. A roll-forward asks the user to
 * approve WARD history on the device, which does not belong in a payment: if wardd needs one, the
 * sync fails and the payment goes on without the contact's name.
 */
export const SIGNING_SYNC_MESSAGES: readonly MessageKey[] = SYNC_MESSAGES.filter(
    name => name !== 'WardRollForward',
);

/**
 * The messages each `wardRelay` operation may put on the device. wardd, or whatever answers on its
 * port, is not trusted with the device: without this list it could read xpubs or drive any other
 * flow through a WARD call. The revert messages are on no list, because Connect never asks wardd
 * for a revert.
 */
const WARD_RELAY_ALLOWLIST = {
    sync: SYNC_MESSAGES,
    catchUp: ['WardCatchUp', 'WardChainLinkAck'],
    // A flush starts with a sync and syncs again after each publication.
    flush: [...SYNC_MESSAGES, 'WardFlushQueue', 'WardEntryAck'],
    status: [],
} as const satisfies Record<WardRelay['op'], readonly MessageKey[]>;

export const getWardRelayAllowlist = ({
    op,
    rejoin,
}: Pick<WardRelay, 'op' | 'rejoin'>): readonly MessageKey[] =>
    op === 'sync' && rejoin ? [...SYNC_MESSAGES, 'WardRejoin'] : WARD_RELAY_ALLOWLIST[op];

type CreateRelayDeviceParams = {
    cmd: ReturnType<typeof DeviceCommands>;
    allowed: readonly MessageKey[];
    /** Names the operation in the refusal wardd reports. */
    op: string;
};

/**
 * The device as wardd sees it during one operation: only `allowed` messages reach it. A refused
 * message, like a device `Failure`, goes back to wardd as a `Failure` rather than ending the call
 * here; it is the conversation's to see, and wardd reports it as `device_failure`.
 */
export const createRelayDevice =
    ({ cmd, allowed, op }: CreateRelayDeviceParams): OnDeviceCall =>
    async ({ name, message }) => {
        if (!(allowed as readonly string[]).includes(name)) {
            return {
                name: 'Failure',
                message: {
                    code: 'Failure_UnexpectedMessage',
                    message: `wardd may not send ${name} during ${op}`,
                },
            };
        }
        try {
            const res = await cmd.relayCall(name, stripAbsent(message));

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
