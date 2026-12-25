import {
    ContactGetIdentity as ContactGetIdentitySchema,
    ExperimentalMethod,
    type PROTO,
} from '@trezor/connect-common';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';

export default class ContactGetIdentity extends AbstractMethod<
    'contactGetIdentity',
    PROTO.ContactGetIdentity
> {
    constructor(message: MethodMessage<'contactGetIdentity'>) {
        const { payload } = message;

        Assert(ContactGetIdentitySchema, payload);
        Assert(ExperimentalMethod, payload);

        super(message, { show_display: payload.showOnTrezor });
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const { message } = await cmd.typedCall(
            'ContactGetIdentity',
            'ContactIdentity',
            this.params,
        );

        return message;
    }
}
