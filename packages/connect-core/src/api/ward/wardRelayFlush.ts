import { WardRelayFlush as WardRelayFlushSchema } from '@trezor/connect-common/src/types/api/ward/wardRelayFlush';
import { Assert } from '@trezor/schema-utils';

import { AbstractWardRelay } from './AbstractWardRelay';
import type { MethodMessage } from '../../core/AbstractMethod';

/** Publishes the device's queue, up to `maxBatch` changes folded into one transition. */
export default class WardRelayFlush extends AbstractWardRelay<'wardRelayFlush'> {
    constructor(message: MethodMessage<'wardRelayFlush'>) {
        Assert(WardRelayFlushSchema, message.payload);
        super(message, message.payload, 'flush', { maxBatch: message.payload.maxBatch });
    }
}
