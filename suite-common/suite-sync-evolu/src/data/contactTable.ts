import {
    type Evolu,
    type InferRow,
    NonEmptyTrimmedString100,
    NonEmptyTrimmedString1000,
    type ObjectType,
    type QueryRows,
    createIdFromString,
    createQueryBuilder,
    id,
    nullOr,
    object,
} from '@evolu/common';

import {
    type ContactTable,
    type EntityListener,
    type SuiteSyncContact,
    createSuiteSyncContactId,
    createSuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import { err, ok } from '@trezor/type-utils';

import { ContactIdColumn } from './contactIdColumn';

// The HMAC-SHA256 that the Trezor returns for a contact's identity key and name. Anything else that
// ever goes to the `mac` column needs a kind of its own.
const MAC_AUTHORIZATION_KIND = 'mac-v1';

export const ContactEvoluId = id('ContactEvoluId');
export type ContactEvoluId = typeof ContactEvoluId.Output;

const contactTableColumns = {
    id: ContactEvoluId,
    contactId: ContactIdColumn,
    name: nullOr(NonEmptyTrimmedString1000), // Null in a removed contact.
    mac: nullOr(NonEmptyTrimmedString1000),
    authorizationKind: nullOr(NonEmptyTrimmedString100), // How to read `mac`.
};

export const ContactEvoluSchema: ObjectType<typeof contactTableColumns> =
    object(contactTableColumns);

/**
 * IMPORTANT: Only additive changes allowed. Schema MUST BE always backwards
 *            compatible!
 */
export const ContactTableSchema = {
    contact: contactTableColumns,
};

const createQuery = createQueryBuilder(ContactTableSchema);

// Names and contact IDs are confidential and an error may end up in a log, so it carries only the
// kind of failure, never the refused value.
const refuse = (reason: string) => err(createSuiteSyncUpdateError({ table: 'contact', reason }));

export class ContactEvoluTable implements ContactTable {
    constructor(private evolu: Evolu<typeof ContactTableSchema>) {}

    /** Adds, renames or authorizes a contact. A null `name` removes it. */
    update = ({ contactId, name, mac }: Partial<SuiteSyncContact>) => {
        if (contactId === undefined) {
            return refuse('MissingContactId');
        }

        const nameMac = name === null ? null : mac;

        const validated = ContactEvoluSchema.fromUnknown({
            id: createIdFromString<'ContactEvoluId'>(createSuiteSyncContactId(contactId)),
            contactId,
            name,
            mac: nameMac,
            authorizationKind: nameMac === null ? null : MAC_AUTHORIZATION_KIND,
        });

        if (!validated.ok) {
            return refuse(validated.error.type);
        }

        // Always all columns. Evolu merges concurrent writes column by column, so after a partial
        // write a name could end up with the MAC of another one.
        this.evolu.upsert('contact', validated.value);

        return ok();
    };

    private getQuery = () => createQuery(db => db.selectFrom('contact').selectAll());

    subscribe = ({ onChange }: EntityListener<SuiteSyncContact>) => {
        const query = this.getQuery();
        let isSubscribed = true;

        const process = (rows: QueryRows<InferRow<typeof query>>) => {
            if (!isSubscribed) {
                return;
            }

            const contacts: SuiteSyncContact[] = [];

            for (const row of rows) {
                if (row.contactId === null) {
                    continue;
                }

                contacts.push({
                    id: createSuiteSyncContactId(row.contactId),
                    contactId: row.contactId,
                    name: row.name,
                    mac: row.authorizationKind === MAC_AUTHORIZATION_KIND ? row.mac : null,
                    authorizationKind: row.authorizationKind,
                });
            }

            if (contacts.length > 0) {
                onChange(contacts);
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
