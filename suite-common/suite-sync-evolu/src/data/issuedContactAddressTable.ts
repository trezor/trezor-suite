import {
    type Evolu,
    type InferRow,
    NonEmptyTrimmedString100,
    NonEmptyTrimmedString1000,
    NonNegativeInt,
    type ObjectType,
    type QueryRows,
    createIdFromString,
    createQueryBuilder,
    id,
    nullOr,
    object,
    sqliteTrue,
} from '@evolu/common';

import {
    type CreateSuiteSyncIssuedContactAddressIdParams,
    type EntityListener,
    type IssuedContactAddressTable,
    type SuiteSyncIssuedContactAddress,
    createSuiteSyncIssuedContactAddressId,
    createSuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

export const IssuedContactAddressEvoluId = id('IssuedContactAddressEvoluId');
export type IssuedContactAddressEvoluId = typeof IssuedContactAddressEvoluId.Output;

const createIssuedContactAddressEvoluId = (params: CreateSuiteSyncIssuedContactAddressIdParams) =>
    IssuedContactAddressEvoluId.from(
        createIdFromString(createSuiteSyncIssuedContactAddressId(params)),
    );

const issuedContactAddressTableColumns = {
    id: IssuedContactAddressEvoluId,
    contactId: NonEmptyTrimmedString1000,
    networkSymbol: NonEmptyTrimmedString100,
    slip44: NonNegativeInt,
    address: NonEmptyTrimmedString1000,
    path: NonEmptyTrimmedString100,
    signature: NonEmptyTrimmedString1000,
    issuedAt: NonNegativeInt,
    sentAt: nullOr(NonNegativeInt),
};

export const IssuedContactAddressEvoluSchema: ObjectType<typeof issuedContactAddressTableColumns> =
    object(issuedContactAddressTableColumns);

/**
 * IMPORTANT: Only additive changes allowed. Schema MUST BE always backwards
 *            compatible!
 */
export const IssuedContactAddressTableSchema = {
    issuedContactAddress: issuedContactAddressTableColumns,
};

const createQuery = createQueryBuilder(IssuedContactAddressTableSchema);

// Addresses, contact IDs and signatures are confidential, and the error may end up in a log or an error
// report, so it carries only the kind of failure, never the refused value.
const refuse = (reason: string) =>
    err(createSuiteSyncUpdateError({ table: 'issuedContactAddress', reason }));

export class IssuedContactAddressEvoluTable implements IssuedContactAddressTable {
    constructor(private evolu: Evolu<typeof IssuedContactAddressTableSchema>) {}

    /**
     * With `contactId`, writes the issued row. Without it, only stamps `sentAt`, so a stamp never
     * rewrites the contact ID, signature or issue time that another Suite may have written.
     */
    update = ({
        contactId,
        networkSymbol,
        slip44,
        address,
        path,
        signature,
        issuedAt,
        sentAt,
    }: Partial<SuiteSyncIssuedContactAddress>) => {
        if (address === undefined || networkSymbol === undefined) {
            return refuse('MissingKey');
        }

        const idResult = createIssuedContactAddressEvoluId({ address, networkSymbol });

        if (!idResult.ok) {
            return refuse('InvalidId');
        }

        if (contactId === undefined) {
            if (sentAt === undefined || sentAt === null) {
                return refuse('MissingSentAt');
            }

            const validatedSentAt = NonNegativeInt.fromUnknown(sentAt);

            if (!validatedSentAt.ok) {
                return refuse(validatedSentAt.error.type);
            }

            this.evolu.update('issuedContactAddress', {
                id: idResult.value,
                sentAt: validatedSentAt.value,
            });

            return ok();
        }

        const validated = IssuedContactAddressEvoluSchema.fromUnknown({
            id: idResult.value,
            contactId,
            networkSymbol,
            slip44,
            address,
            path,
            signature,
            issuedAt,
            sentAt: sentAt ?? null,
        });

        if (!validated.ok) {
            return refuse(validated.error.type);
        }

        // Evolu writes only the columns given. Leaving out an unset `sentAt` keeps the stamp of an
        // earlier send when a row is attested again.
        const { sentAt: validatedSentAt, ...values } = validated.value;
        this.evolu.upsert(
            'issuedContactAddress',
            validatedSentAt === null ? values : { ...values, sentAt: validatedSentAt },
        );

        return ok();
    };

    private getQuery = () => createQuery(db => db.selectFrom('issuedContactAddress').selectAll());

    subscribe = ({ onChange }: EntityListener<SuiteSyncIssuedContactAddress>) => {
        const query = this.getQuery();
        let isSubscribed = true;

        const toIssuedContactAddresses = (rows: QueryRows<InferRow<typeof query>>) => {
            const issuedContactAddresses: SuiteSyncIssuedContactAddress[] = [];

            for (const row of rows) {
                if (
                    row.contactId === null ||
                    row.networkSymbol === null ||
                    row.slip44 === null ||
                    row.address === null ||
                    row.path === null ||
                    row.signature === null ||
                    row.issuedAt === null ||
                    row.isDeleted === sqliteTrue
                ) {
                    continue;
                }

                const key = {
                    address: row.address,
                    networkSymbol: asNetworkSymbol(row.networkSymbol),
                };

                // A row whose id is not derived from its key was not written by this table.
                const expectedId = createIssuedContactAddressEvoluId(key);
                if (!expectedId.ok || row.id !== expectedId.value) {
                    continue;
                }

                issuedContactAddresses.push({
                    id: createSuiteSyncIssuedContactAddressId(key),
                    ...key,
                    contactId: row.contactId,
                    slip44: row.slip44,
                    path: row.path,
                    signature: row.signature,
                    issuedAt: row.issuedAt,
                    sentAt: row.sentAt,
                });
            }

            return issuedContactAddresses;
        };

        // Rows are never deleted, so an empty change carries no news.
        const unsubscribe = this.evolu.subscribeQuery(query)(() => {
            const issuedContactAddresses = toIssuedContactAddresses(this.evolu.getQueryRows(query));

            if (issuedContactAddresses.length > 0) {
                onChange(issuedContactAddresses);
            }
        });

        // The first load emits even an empty list: the issuer waits for it before counting what a
        // requester already holds. After an unsubscribe it would mark a cleared wallet as loaded.
        this.evolu.loadQuery(query).then(rows => {
            if (isSubscribed) {
                onChange(toIssuedContactAddresses(rows));
            }
        });

        return () => {
            isSubscribed = false;
            unsubscribe();
        };
    };
}
