import {
    type Evolu,
    type InferRow,
    NonEmptyTrimmedString100,
    NonEmptyTrimmedString1000,
    NonNegativeInt,
    type ObjectType,
    type QueryRows,
    SqliteBoolean,
    createIdFromString,
    createQueryBuilder,
    id,
    nullOr,
    object,
    sqliteTrue,
} from '@evolu/common';

import {
    type ContactAddressTable,
    type EntityListener,
    type SuiteSyncContactAddress,
    createSuiteSyncContactAddressId,
    createSuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { ContactIdColumn } from './contactIdColumn';

export const ContactAddressEvoluId = id('ContactAddressEvoluId');
export type ContactAddressEvoluId = typeof ContactAddressEvoluId.Output;

const contactAddressTableColumns = {
    id: ContactAddressEvoluId,
    contactId: ContactIdColumn,
    networkSymbol: NonEmptyTrimmedString100,
    slip44: NonNegativeInt,
    address: NonEmptyTrimmedString1000,
    signature: nullOr(NonEmptyTrimmedString1000), // Null in a removed address.
    paid: nullOr(SqliteBoolean),
};

export const ContactAddressEvoluSchema: ObjectType<typeof contactAddressTableColumns> = object(
    contactAddressTableColumns,
);

/**
 * IMPORTANT: Only additive changes allowed. Schema MUST BE always backwards
 *            compatible!
 */
export const ContactAddressTableSchema = {
    contactAddress: contactAddressTableColumns,
};

const createQuery = createQueryBuilder(ContactAddressTableSchema);

// Addresses and contact IDs are confidential and an error may end up in a log, so it carries only
// the kind of failure, never the refused value.
const refuse = (reason: string) =>
    err(createSuiteSyncUpdateError({ table: 'contactAddress', reason }));

export class ContactAddressEvoluTable implements ContactAddressTable {
    constructor(private evolu: Evolu<typeof ContactAddressTableSchema>) {}

    /**
     * Adds an address, or removes it with a null `signature`. A payment is a write of its own, with
     * `isPaid` and no `signature`.
     */
    update = ({
        contactId,
        networkSymbol,
        slip44,
        address,
        signature,
        isPaid,
    }: Partial<SuiteSyncContactAddress>) => {
        if (contactId === undefined || networkSymbol === undefined || address === undefined) {
            return refuse('MissingKey');
        }

        if (signature === undefined && isPaid !== true) {
            return refuse('MissingSignature');
        }

        // The later write of a column wins, so a payment that repeated the signature would bring
        // back an address that another Suite has removed and this one has not synced yet.
        if (typeof signature === 'string' && isPaid === true) {
            return refuse('PaymentWithSignature');
        }

        const validated = ContactAddressEvoluSchema.fromUnknown({
            id: createIdFromString<'ContactAddressEvoluId'>(
                createSuiteSyncContactAddressId({ contactId, networkSymbol, address }),
            ),
            contactId,
            networkSymbol,
            slip44,
            address,
            signature: signature ?? null,
            paid: isPaid === true ? sqliteTrue : null,
        });

        if (!validated.ok) {
            return refuse(validated.error.type);
        }

        // Evolu writes only the columns given. Leaving out an unset `paid` keeps the flag that
        // another Suite may have set and this one has not synced yet.
        const { signature: validSignature, paid, ...values } = validated.value;
        this.evolu.upsert('contactAddress', {
            ...values,
            ...(signature === undefined ? {} : { signature: validSignature }),
            ...(paid === null ? {} : { paid }),
        });

        return ok();
    };

    private getQuery = () => createQuery(db => db.selectFrom('contactAddress').selectAll());

    subscribe = ({ onChange }: EntityListener<SuiteSyncContactAddress>) => {
        const query = this.getQuery();
        let isSubscribed = true;

        const process = (rows: QueryRows<InferRow<typeof query>>) => {
            if (!isSubscribed) {
                return;
            }

            const contactAddresses: SuiteSyncContactAddress[] = [];

            for (const row of rows) {
                if (
                    row.contactId === null ||
                    row.networkSymbol === null ||
                    row.slip44 === null ||
                    row.address === null
                ) {
                    continue;
                }

                const key = {
                    contactId: row.contactId,
                    networkSymbol: asNetworkSymbol(row.networkSymbol),
                    address: row.address,
                };

                // Removed addresses too. Listeners only add and replace, so a running Suite would
                // keep the signature of an address that just went missing.
                contactAddresses.push({
                    id: createSuiteSyncContactAddressId(key),
                    ...key,
                    slip44: row.slip44,
                    signature: row.signature,
                    isPaid: row.paid === sqliteTrue,
                });
            }

            if (contactAddresses.length > 0) {
                onChange(contactAddresses);
            }
        };

        const unsubscribe = this.evolu.subscribeQuery(query)(() => {
            process(this.evolu.getQueryRows(query));
        });
        this.evolu.loadQuery(query).then(process);

        return () => {
            isSubscribed = false;
            unsubscribe();
        };
    };
}
