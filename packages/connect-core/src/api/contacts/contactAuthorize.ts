import {
    ContactAuthorize as ContactAuthorizeSchema,
    ExperimentalMethod,
    type PROTO,
} from '@trezor/connect-common';
import { Assert } from '@trezor/schema-utils';

import { assertContactName, assertContactPubkey } from './contactsValidator';
import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';

export default class ContactAuthorize extends AbstractMethod<
    'contactAuthorize',
    PROTO.ContactAuthorize
> {
    constructor(message: MethodMessage<'contactAuthorize'>) {
        const { payload } = message;

        Assert(ContactAuthorizeSchema, payload);
        Assert(ExperimentalMethod, payload);
        assertContactPubkey(payload.pubkey);
        assertContactName(payload.name);

        super(message, { pubkey: payload.pubkey, name: payload.name });
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const { message } = await cmd.typedCall(
            'ContactAuthorize',
            'ContactAuthorization',
            this.params,
        );

        return message;
    }
}
