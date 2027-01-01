import { WardRelaySync as WardRelaySyncSchema } from '@trezor/connect-common/src/types/api/ward/wardRelaySync';
import { Assert } from '@trezor/schema-utils';

import { AbstractWardRelay } from './AbstractWardRelay';
import type { MethodMessage } from '../../core/AbstractMethod';

/** Brings the device to the WM's head; `rejoin` leaves a forked history. */
export default class WardRelaySync extends AbstractWardRelay<'wardRelaySync'> {
    constructor(message: MethodMessage<'wardRelaySync'>) {
        Assert(WardRelaySyncSchema, message.payload);
        super(message, message.payload, 'sync', { rejoin: message.payload.rejoin });
    }
}
