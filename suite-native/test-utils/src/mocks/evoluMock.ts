export const createEvolu = jest.fn();
export const evolu = jest.fn();
export const SyncOwner = jest.fn();
export const createOwnerWebSocketTransport = jest.fn();
export const Evolu = jest.fn();

export const evoluReactNativeDeps = {
    reload: jest.fn(),
    platformInfo: {},
};

export const systemColumns = {
    difference: jest.fn(() => []),
};

export const Schema = {
    systemColumns,
};

export const id = jest.fn((name: string) => ({
    Type: Symbol(name),
    name,
}));

export const object = jest.fn((_props: any) => ({
    from: jest.fn((value: any) => ({ ok: true, value })),
    fromUnknown: jest.fn((value: any) => ({ ok: true, value })),
}));
const createMockType = () => ({
    from: jest.fn((value: any) => ({ ok: true, value })),
    fromUnknown: jest.fn((value: any) => ({ ok: true, value })),
});
export const createType = jest.fn(createMockType);
export const brand = jest.fn(createMockType);
export const minLength = jest.fn(() => jest.fn(createMockType));
export const maxLength = jest.fn(() => jest.fn(createMockType));
export const ok = jest.fn((value: any) => ({ ok: true, value }));
export const err = jest.fn((error: any) => ({ ok: false, error }));
export const createQueryBuilder = jest.fn(() => jest.fn(() => ({})));
export const createIdFromString = jest.fn((str: string) => str);
export const createConsoleFormatter = jest.fn(() => jest.fn(() => ({})));
export const createConsole = jest.fn(() => ({}));
export const createEvoluDeps = jest.fn(() => ({
    evoluError: { subscribe: jest.fn() },
}));
export const createRun = jest.fn(() => jest.fn());
export const table = jest.fn(() => ({}));
export const database = jest.fn(() => ({}));
export const column = jest.fn(() => ({}));
export const cast = jest.fn((value: any) => value);
export const nullOr = jest.fn((schema: any) => schema);
export const NonEmptyTrimmedString1000 = jest.fn();
export const NonEmptyTrimmedString100 = jest.fn();
export const String = jest.fn();
export const Boolean = jest.fn();
export const Int = jest.fn();
export const SqliteBoolean = jest.fn();
export const Nullable = jest.fn();
