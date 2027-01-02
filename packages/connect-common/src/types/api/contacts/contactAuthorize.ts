import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { ContactAuthorize } from './common';
import type { ExperimentalMethod, Params, Response } from '../../params';

// The device shows the name and the contact ID and, once the user confirms, returns a code that
// binds the two for this wallet. Signing shows the name for an output whose address that contact
// attested, when the output carries the name and the code.
export declare function contactAuthorize(
    params: Params<ContactAuthorize & ExperimentalMethod>,
): Response<PROTO.ContactAuthorization>;
