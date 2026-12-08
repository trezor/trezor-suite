import type { DataTag, DefaultError, QueryFunction } from '@tanstack/react-query';

type KeyParts = readonly [unknown, ...unknown[]];

type DynamicKeyResult =
    KeyParts | { queryKey: KeyParts; queryFn?: QueryFunction; contextQueries?: QueryKeySchema };

/**
 * `null` is a key without parameters; a function returns the parameters of its key, or an object
 * with them as `queryKey`, optionally with the key's `queryFn` and with child keys under it as
 * `contextQueries`.
 */
export interface QueryKeySchema {
    [name: string]: null | ((...args: any[]) => DynamicKeyResult);
}

type StaticKey<Key extends readonly unknown[]> = { _def: Key; queryKey: Key };

type DynamicKey<Base extends readonly unknown[], Result> = Result extends KeyParts
    ? { queryKey: readonly [...Base, ...Result] }
    : Result extends { queryKey: infer Parts extends KeyParts }
      ? KeyOptions<readonly [...Base, ...Parts], Result>
      : never;

// A key with a query function is tagged with its data type, as `queryOptions` tags it, so the
// query client types `getQueryData` and `setQueryData` for it.
type KeyOptions<Key extends readonly unknown[], Result> = (Result extends {
    queryFn: (...args: any[]) => infer Data;
}
    ? {
          queryKey: DataTag<Key, Awaited<Data>, DefaultError>;
          queryFn: QueryFunction<Awaited<Data>, Key>;
      }
    : { queryKey: Key }) &
    (Result extends { contextQueries: infer Children }
        ? { _ctx: QueryKeyEntries<Key, Children> }
        : unknown);

type QueryKeyEntry<Key extends readonly unknown[], Entry> = Entry extends null
    ? StaticKey<Key>
    : Entry extends (...args: infer Args) => infer Result
      ? ((...args: Args) => DynamicKey<Key, Result>) & { _def: Key }
      : never;

type QueryKeyEntries<Base extends readonly unknown[], Schema> = {
    [Name in keyof Schema & string]: QueryKeyEntry<readonly [...Base, Name], Schema[Name]>;
};

export type QueryKeyRegistry<Scope extends string, Schema extends QueryKeySchema> = {
    _def: readonly [Scope];
} & QueryKeyEntries<readonly [Scope], Schema>;

const createEntries = (base: readonly unknown[], schema: QueryKeySchema): object =>
    Object.fromEntries(
        Object.entries(schema).map(([name, entry]) => {
            const key = [...base, name];
            if (entry === null) return [name, { _def: key, queryKey: key }];

            const createKey = (...args: unknown[]) => {
                const result = entry(...args);
                if (!('queryKey' in result)) return { queryKey: [...key, ...result] };

                const queryKey = [...key, ...result.queryKey];

                return {
                    queryKey,
                    ...(result.queryFn && { queryFn: result.queryFn }),
                    ...(result.contextQueries && {
                        _ctx: createEntries(queryKey, result.contextQueries),
                    }),
                };
            };

            return [name, Object.assign(createKey, { _def: key })];
        }),
    );

/**
 * Typed query keys of one feature, each prefixed with the feature's scope and the key's name,
 * so `_def` of a registry or a key is the prefix that matches every query under it.
 *
 * There is deliberately no `mergeQueryKeys`: an app exposes its registries as one namespace
 * (`import * as registries`) typed with `ScopedQueryKeyRegistries`, which gives the same shape
 * from a single list and keeps the emitted declaration small, where a merged object's type would
 * have to be written out by hand.
 */
export const createQueryKeys = <const Scope extends string, Schema extends QueryKeySchema>(
    scope: Scope,
    schema: Schema,
): QueryKeyRegistry<Scope, Schema> =>
    ({ _def: [scope], ...createEntries([scope], schema) }) as QueryKeyRegistry<Scope, Schema>;
