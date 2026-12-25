import { WardRelayParams } from '@trezor/connect-common/src/types/api/ward/wardRelay';
import { Assert } from '@trezor/schema-utils';

import { AbstractWardRelay } from './AbstractWardRelay';
import type { MethodMessage } from '../../core/AbstractMethod';

/** With no WM, walks the device to the replica's head. */
export default class WardRelayCatchUp extends AbstractWardRelay<'wardRelayCatchUp'> {
    constructor(message: MethodMessage<'wardRelayCatchUp'>) {
        Assert(WardRelayParams, message.payload);
        super(message, message.payload, 'catchUp');
    }
}
