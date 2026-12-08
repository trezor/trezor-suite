/**
 * Query key registries named after their own scopes. A registry exported under another name is
 * `never`, so the assignment fails to compile; as export names are unique, so are the scopes.
 */
export type ScopedQueryKeyRegistries<Registries> = {
    [Name in keyof Registries]: Registries[Name] extends { _def: readonly [Name] }
        ? Registries[Name]
        : never;
};
