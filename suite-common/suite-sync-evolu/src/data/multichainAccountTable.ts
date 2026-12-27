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
    type EntityListener,
    type MultichainAccountTable,
    type SuiteSyncMultichainAccount,
    createSuiteSyncMultichainAccountId,
    createSuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import { err, ok } from '@trezor/type-utils';
import { parseJSON } from '@trezor/utils';

import { normalizeLabel } from './normalizeLabel';

export const MultichainAccountEvoluId = id('MultichainAccountEvoluId');
export type MultichainAccountEvoluId = typeof MultichainAccountEvoluId.Output;

const multichainAccountTableColumns = {
    id: MultichainAccountEvoluId,
    accountIndex: NonEmptyTrimmedString100, // 0, 1, 2, ... as text, like every other column
    name: nullOr(NonEmptyTrimmedString100),
    icon: nullOr(NonEmptyTrimmedString100),
    colour: nullOr(NonEmptyTrimmedString100),
    // Flags and short lists that always change together with a user action, kept as one JSON text.
    options: nullOr(NonEmptyTrimmedString1000),
};

export const MultichainAccountEvoluSchema: ObjectType<typeof multichainAccountTableColumns> =
    object(multichainAccountTableColumns);

/**
 * IMPORTANT: Only additive changes allowed. Schema MUST BE always backwards
 *            compatible!
 */
export const MultichainAccountTableSchema = {
    multichainAccount: multichainAccountTableColumns,
};

type Options = {
    isArchived?: boolean;
    isCreatedByUser?: boolean;
    addedNetworkSymbols?: string[];
    hiddenNetworkSymbols?: string[];
    disabledAccountTypes?: string[];
};

const readBoolean = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

const readStrings = (value: unknown) =>
    Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : undefined;

const hasKey = <Key extends string>(value: object, key: Key): value is Record<Key, unknown> =>
    key in value;

const readField = (value: object, key: string): unknown =>
    hasKey(value, key) ? value[key] : undefined;

// The text comes from another client, possibly a newer one, so nothing in it is taken on trust:
// unknown fields are ignored and malformed ones read as not set.
const parseOptions = (text: string | null): Options => {
    if (text === null) {
        return {};
    }

    const parsed = parseJSON(text);

    if (typeof parsed !== 'object' || parsed === null) {
        return {};
    }

    return {
        isArchived: readBoolean(readField(parsed, 'isArchived')),
        isCreatedByUser: readBoolean(readField(parsed, 'isCreatedByUser')),
        addedNetworkSymbols: readStrings(readField(parsed, 'addedNetworkSymbols')),
        hiddenNetworkSymbols: readStrings(readField(parsed, 'hiddenNetworkSymbols')),
        disabledAccountTypes: readStrings(readField(parsed, 'disabledAccountTypes')),
    };
};

const createQuery = createQueryBuilder(MultichainAccountTableSchema);

export class EvoluMultichainAccountTable implements MultichainAccountTable {
    constructor(private evolu: Evolu<typeof MultichainAccountTableSchema>) {}

    update = (multichainAccount: SuiteSyncMultichainAccount) => {
        const { accountIndex } = multichainAccount;
        const idResult = MultichainAccountEvoluId.from(
            createIdFromString(createSuiteSyncMultichainAccountId(accountIndex)),
        );

        if (!idResult.ok) {
            return err(createSuiteSyncUpdateError(idResult.error));
        }

        const options: Options = {
            isArchived: multichainAccount.isArchived,
            isCreatedByUser: multichainAccount.isCreatedByUser,
            addedNetworkSymbols: multichainAccount.addedNetworkSymbols,
            hiddenNetworkSymbols: multichainAccount.hiddenNetworkSymbols,
            disabledAccountTypes: multichainAccount.disabledAccountTypes,
        };

        const validated = MultichainAccountEvoluSchema.fromUnknown({
            id: idResult.value,
            accountIndex: String(accountIndex),
            name: normalizeLabel(multichainAccount.name),
            icon: normalizeLabel(multichainAccount.icon),
            colour: normalizeLabel(multichainAccount.colour),
            options: JSON.stringify(options),
        });

        if (!validated.ok) {
            return err(createSuiteSyncUpdateError({ caused: validated.error }));
        }

        this.evolu.upsert('multichainAccount', validated.value);

        return ok();
    };

    private getQuery = () => createQuery(db => db.selectFrom('multichainAccount').selectAll());

    subscribe = ({ onChange }: EntityListener<SuiteSyncMultichainAccount>) => {
        const query = this.getQuery();

        const process = (rows: QueryRows<InferRow<typeof query>>) => {
            const multichainAccounts: SuiteSyncMultichainAccount[] = [];

            for (const row of rows) {
                const accountIndex = Number(row.accountIndex);

                if (
                    row.accountIndex === null ||
                    !Number.isInteger(accountIndex) ||
                    accountIndex < 0
                ) {
                    continue;
                }

                const options = parseOptions(row.options);

                multichainAccounts.push({
                    id: createSuiteSyncMultichainAccountId(accountIndex),
                    accountIndex,
                    name: row.name,
                    icon: row.icon,
                    colour: row.colour,
                    isArchived: options.isArchived ?? false,
                    isCreatedByUser: options.isCreatedByUser ?? false,
                    addedNetworkSymbols: options.addedNetworkSymbols ?? [],
                    hiddenNetworkSymbols: options.hiddenNetworkSymbols ?? [],
                    disabledAccountTypes: options.disabledAccountTypes ?? [],
                });
            }

            if (multichainAccounts.length > 0) {
                onChange(multichainAccounts);
            }
        };

        const unsubscribe = this.evolu.subscribeQuery(query)(() => {
            process(this.evolu.getQueryRows(query));
        });
        this.evolu.loadQuery(query).then(process);

        return unsubscribe;
    };
}
