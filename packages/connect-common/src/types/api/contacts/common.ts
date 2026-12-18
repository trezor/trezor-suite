import { type Static, Type } from '@trezor/schema-utils';

export type ContactGetIdentity = Static<typeof ContactGetIdentity>;
export const ContactGetIdentity = Type.Object({
    showOnTrezor: Type.Optional(Type.Boolean()),
});

// A contact's x-only identity public key (hex) and the name to show for it on this wallet's Trezor.
export type ContactAuthorize = Static<typeof ContactAuthorize>;
export const ContactAuthorize = Type.Object({
    pubkey: Type.String(),
    name: Type.String(),
});

// The x-only public key (hex) of the key that this wallet's contacts send it messages to.
export type ContactAttestMessagingKey = Static<typeof ContactAttestMessagingKey>;
export const ContactAttestMessagingKey = Type.Object({
    messagingPubkey: Type.String(),
});
