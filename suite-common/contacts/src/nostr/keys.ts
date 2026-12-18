// Generic nostr (NIP-01 keys), with nothing of contacts in it. The files in this folder are what a
// nostr library such as nostr-tools would replace; the rest of the package uses nostr only through
// them.

import { schnorr, secp256k1 } from '@noble/curves/secp256k1.js';
import { hex } from '@scure/base';

const PUBKEY_HEX = /^[0-9a-f]{64}$/;

/** Whether `pubkey` is the hex of a BIP-340 public key, i.e. of a point on the curve. */
export const isNostrPublicKey = (pubkey: string) =>
    PUBKEY_HEX.test(pubkey) && secp256k1.utils.isValidPublicKey(hex.decode(`02${pubkey}`), true);

export const isNostrSecretKey = (secretKey: Uint8Array) =>
    secp256k1.utils.isValidSecretKey(secretKey);

/** A random secret key, e.g. for an event authored by a key made for that one event. */
export const generateNostrSecretKey = () => secp256k1.utils.randomSecretKey();

/** The x-only public key of `secretKey`, hex. */
export const getNostrPublicKey = (secretKey: Uint8Array) =>
    hex.encode(schnorr.getPublicKey(secretKey));
