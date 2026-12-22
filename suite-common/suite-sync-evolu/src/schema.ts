import { AccountTableSchema } from './data/accountTable';
import { AddressTableSchema } from './data/addressTable';
import { ContactAddressTableSchema } from './data/contactAddressTable';
import { ContactTableSchema } from './data/contactTable';
import { IssuedContactAddressTableSchema } from './data/issuedContactAddressTable';
import { OutputTableSchema } from './data/outputTable';
import { WalletTableSchema } from './data/walletTable';

// Keep this explicit intersection to prevent TypeScript from expanding every table in the
// emitted declaration.
type SuiteSyncSchema = typeof WalletTableSchema &
    typeof AccountTableSchema &
    typeof AddressTableSchema &
    typeof OutputTableSchema &
    typeof ContactTableSchema &
    typeof ContactAddressTableSchema &
    typeof IssuedContactAddressTableSchema;

export const Schema: SuiteSyncSchema = {
    ...WalletTableSchema,
    ...AccountTableSchema,
    ...AddressTableSchema,
    ...OutputTableSchema,
    ...ContactTableSchema,
    ...ContactAddressTableSchema,
    ...IssuedContactAddressTableSchema,
};
