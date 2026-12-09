import {
    type DataTag,
    type DefaultError,
    type QueryFunction,
    type SkipToken,
    type UseQueryOptions,
    queryOptions,
} from '@tanstack/react-query';

type KeyParts = readonly [unknown, ...unknown[]];

// Options a key may define next to its query function, as `queryOptions` takes them.
type KeyQueryOptions = Partial<Omit<UseQueryOptions<any, any, any, any>, 'queryKey' | 'queryFn'>>;

type DynamicKeyResult =
    | KeyParts
    | ({
          queryKey: KeyParts;
          queryFn?: QueryFunction | SkipToken;
          contextQueries?: QueryKeySchema;
      } & KeyQueryOptions);

type StaticKeyOptions = { queryFn: QueryFunction } & KeyQueryOptions;

/**
 * A key without parameters is `null`, or its query options: its `queryFn` and defaults such as
 * `staleTime`. A function returns the parameters of its key, or the key's query options with them
 * as `queryKey`, and child keys under it as `contextQueries`.
 *
 * Dependencies of the fetch that do not identify the data, such as `dispatch` or an injected
 * service, are trailing parameters left out of `queryKey`. Where code only reads the cache, they
 * are optional and the entry returns `skipToken` without them, so the reader builds the same
 * typed key.
 */
export interface QueryKeySchema {
    [name: string]: null | StaticKeyOptions | ((...args: any[]) => DynamicKeyResult);
}

type StaticKey<Key extends readonly unknown[]> = { _def: Key; queryKey: Key };

type DynamicKey<Base extends readonly unknown[], Result> = Result extends KeyParts
    ? { queryKey: readonly [...Base, ...Result] }
    : Result extends { queryKey: infer Parts extends KeyParts }
      ? KeyOptions<readonly [...Base, ...Parts], Result>
      : never;

// Keys are built by `queryOptions`, which tags a key with a query function with its data type, so
// the query client types `getQueryData` and `setQueryData` for it.
type KeyOptions<Key extends readonly unknown[], Result> = Omit<
    Result,
    'queryKey' | 'queryFn' | 'contextQueries'
> &
    (Result extends { queryFn: infer Fetcher }
        ? Exclude<Fetcher, SkipToken> extends (...args: any[]) => infer Data
            ? {
                  queryKey: DataTag<Key, Awaited<Data>, DefaultError>;
                  queryFn:
                      | QueryFunction<Awaited<Data>, Key>
                      | (SkipToken extends Fetcher ? SkipToken : never);
              }
            : { queryKey: Key }
        : { queryKey: Key }) &
    (Result extends { contextQueries: infer Children }
        ? { _ctx: QueryKeyEntries<Key, Children> }
        : unknown);

type QueryKeyEntry<Key extends readonly unknown[], Entry> = Entry extends null
    ? StaticKey<Key>
    : Entry extends (...args: infer Args) => infer Result
      ? ((...args: Args) => DynamicKey<Key, Result>) & { _def: Key }
      : Entry extends StaticKeyOptions
        ? { _def: Key } & KeyOptions<Key, Entry>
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
            if (typeof entry !== 'function') {
                return [name, { ...queryOptions({ ...entry, queryKey: key }), _def: key }];
            }

            const createKey = (...args: unknown[]) => {
                const result = entry(...args);
                if (!('queryKey' in result)) return { queryKey: [...key, ...result] };

                const { queryKey: parts, contextQueries, ...options } = result;
                const keyOptions = queryOptions({ ...options, queryKey: [...key, ...parts] });

                return contextQueries
                    ? { ...keyOptions, _ctx: createEntries(keyOptions.queryKey, contextQueries) }
                    : keyOptions;
            };

            return [name, Object.assign(createKey, { _def: key })];
        }),
    );

/**
 * Typed query keys of one feature, each prefixed with the feature's scope and the key's name,
 * so `_def` of a registry or a key is the prefix that matches every query under it.
 *
 * There is deliberately no `mergeQueryKeys`: code imports each registry from the package that
 * owns it. Nothing checks that scopes are unique, so pick one no other registry uses: queries of
 * registries sharing a scope are invalidated and removed together.
 */
export const createQueryKeys = <
    const Scope extends string,
    // `_def` is the registry's own prefix, so no key may take its name.
    Schema extends QueryKeySchema & { _def?: never },
>(
    scope: Scope,
    schema: Schema,
): QueryKeyRegistry<Scope, Schema> =>
    ({ ...createEntries([scope], schema), _def: [scope] }) as QueryKeyRegistry<Scope, Schema>;
