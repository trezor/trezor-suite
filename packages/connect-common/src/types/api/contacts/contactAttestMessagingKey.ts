import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { ContactAttestMessagingKey } from './common';
import type { ExperimentalMethod, Params, Response } from '../../params';

// Once the user confirms, the contact identity signs the key that the wallet's contacts send it
// messages to.
export declare function contactAttestMessagingKey(
    params: Params<ContactAttestMessagingKey & ExperimentalMethod>,
): Response<PROTO.ContactMessagingKeyAttestation>;
