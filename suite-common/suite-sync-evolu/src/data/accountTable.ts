import {
    type Evolu,
    type InferRow,
    NonEmptyTrimmedString100,
    NonEmptyTrimmedString1000,
    type ObjectType,
    type QueryRows,
    SqliteBoolean,
    booleanToSqliteBoolean,
    createIdFromString,
    createQueryBuilder,
    id,
    nullOr,
    object,
    optional,
    sqliteBooleanToBoolean,
} from '@evolu/common';

import {
    type AccountTable,
    type EntityListener,
    type SuiteSyncAccount,
    createSuiteSyncAccountId,
    createSuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import { asAccountDescriptor } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { normalizeLabel } from './normalizeLabel';

export const AccountEvoluId = id('AccountEvoluId');
export type AccountEvoluId = typeof AccountEvoluId.Output;

const accountTableColumns = {
    id: AccountEvoluId,
    accountDescriptor: NonEmptyTrimmedString1000, // xpub, ypub, .. descriptor
    networkSymbol: NonEmptyTrimmedString100, // btc, ltc, eth, ...
    label: nullOr(NonEmptyTrimmedString1000),
    isHidden: nullOr(SqliteBoolean),
};

export const AccountEvoluSchema: ObjectType<typeof accountTableColumns> =
    object(accountTableColumns);

// An update may carry only some columns. Evolu writes each column separately, so a column left
// out keeps its stored value: hiding an account keeps its label and relabeling keeps it hidden.
const AccountEvoluUpdateSchema = object({
    id: accountTableColumns.id,
    accountDescriptor: accountTableColumns.accountDescriptor,
    networkSymbol: accountTableColumns.networkSymbol,
    label: optional(accountTableColumns.label),
    isHidden: optional(accountTableColumns.isHidden),
});

/**
 * IMPORTANT: Only additive changes allowed. Schema MUST BE always backwards
 *            compatible!
 */
export const AccountTableSchema = {
    account: accountTableColumns,
};

const createQuery = createQueryBuilder(AccountTableSchema);

type AccountTableUpdate = Pick<SuiteSyncAccount, 'accountDescriptor' | 'networkSymbol'> &
    Partial<Pick<SuiteSyncAccount, 'label' | 'isHidden'>>;

export class EvoluAccountTable implements AccountTable {
    constructor(private evolu: Evolu<typeof AccountTableSchema>) {}

    update = ({ networkSymbol, accountDescriptor, label, isHidden }: AccountTableUpdate) => {
        const idResult = AccountEvoluId.from(
            createIdFromString(createSuiteSyncAccountId(accountDescriptor, networkSymbol)),
        );

        if (!idResult.ok) {
            return err(createSuiteSyncUpdateError(idResult.error));
        }

        const validated = AccountEvoluUpdateSchema.fromUnknown({
            id: idResult.value,
            accountDescriptor,
            networkSymbol,
            ...(label !== undefined && { label: normalizeLabel(label) }),
            ...(isHidden !== undefined && {
                isHidden: isHidden === null ? null : booleanToSqliteBoolean(isHidden),
            }),
        });

        if (!validated.ok) {
            return err(createSuiteSyncUpdateError({ caused: validated.error }));
        }

        this.evolu.upsert('account', validated.value);

        return ok();
    };

    private getQuery = () => createQuery(db => db.selectFrom('account').selectAll());

    subscribe = ({ onChange }: EntityListener<SuiteSyncAccount>) => {
        const query = this.getQuery();

        const process = (accounts: QueryRows<InferRow<typeof query>>) => {
            const acc: SuiteSyncAccount[] = [];

            for (const account of accounts) {
                if (account.accountDescriptor === null || account.networkSymbol === null) {
                    continue;
                }

                const accountDescriptor = asAccountDescriptor(account.accountDescriptor);
                const networkSymbol = asNetworkSymbol(account.networkSymbol);

                acc.push({
                    id: createSuiteSyncAccountId(accountDescriptor, networkSymbol),
                    accountDescriptor,
                    networkSymbol,
                    label: account.label,
                    isHidden:
                        account.isHidden === null ? null : sqliteBooleanToBoolean(account.isHidden),
                });
            }

            if (acc.length > 0) {
                onChange(acc);
            }
        };

        const unsubscribe = this.evolu.subscribeQuery(query)(() => {
            process(this.evolu.getQueryRows(query));
        });
        this.evolu.loadQuery(query).then(process);

        return unsubscribe;
    };
}
