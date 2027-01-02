import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { ContactGetIdentity } from './common';
import type { ExperimentalMethod, Params, Response } from '../../params';

// The wallet's contact identity, a key the device derives only for contacts. With `showOnTrezor`,
// the device also shows it as a contact ID.
export declare function contactGetIdentity(
    params: Params<ContactGetIdentity & ExperimentalMethod>,
): Response<PROTO.ContactIdentity>;
