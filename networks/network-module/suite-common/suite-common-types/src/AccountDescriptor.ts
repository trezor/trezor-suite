import type { Branded } from '@trezor/type-utils';

/**
 * Descriptor or xpub/zpub/..
 */
export type AccountDescriptor = string & Branded<'AccountDescriptor'>;
export const asAccountDescriptor = (value: string) => value as AccountDescriptor;
