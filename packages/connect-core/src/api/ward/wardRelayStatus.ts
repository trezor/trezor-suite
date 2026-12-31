import { WardRelayParams } from '@trezor/connect-common/src/types/api/ward/wardRelay';
import { Assert } from '@trezor/schema-utils';

import { AbstractWardRelay } from './AbstractWardRelay';
import type { MethodMessage } from '../../core/AbstractMethod';

/** The replica's head and the WM's. */
export default class WardRelayStatus extends AbstractWardRelay<'wardRelayStatus'> {
    constructor(message: MethodMessage<'wardRelayStatus'>) {
        Assert(WardRelayParams, message.payload);
        super(message, message.payload, 'status');
    }
}
