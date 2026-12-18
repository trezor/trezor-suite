import {
    ContactAttestMessagingKey as ContactAttestMessagingKeySchema,
    ExperimentalMethod,
    type PROTO,
} from '@trezor/connect-common';
import { Assert } from '@trezor/schema-utils';

import { assertXOnlyPubkey } from './assertXOnlyPubkey';
import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';

export default class ContactAttestMessagingKey extends AbstractMethod<
    'contactAttestMessagingKey',
    PROTO.ContactAttestMessagingKey
> {
    constructor(message: MethodMessage<'contactAttestMessagingKey'>) {
        const { payload } = message;

        Assert(ContactAttestMessagingKeySchema, payload);
        Assert(ExperimentalMethod, payload);
        assertXOnlyPubkey(payload.messagingPubkey, 'messagingPubkey');

        super(message, { messaging_pubkey: payload.messagingPubkey });
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const { message } = await cmd.typedCall(
            'ContactAttestMessagingKey',
            'ContactMessagingKeyAttestation',
            this.params,
        );

        return message;
    }
}
