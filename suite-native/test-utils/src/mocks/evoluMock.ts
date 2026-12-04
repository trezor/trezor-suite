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

// Every mocked Type accepts any value and is callable, so curried combinators such as
// `minLength(1)(String)` and Types used as both values and factories work at module load.
type MockType = ((...args: any[]) => MockType) & Record<string, any>;
const createMockType = (props?: any): MockType =>
    Object.assign((..._args: any[]) => createMockType(), {
        props,
        from: jest.fn((value: any) => ({ ok: true, value })),
        fromUnknown: jest.fn((value: any) => ({ ok: true, value })),
        orThrow: jest.fn((value: any) => value),
        orNull: jest.fn((value: any) => value),
        is: jest.fn(() => true),
        formatError: jest.fn(() => ''),
    });
const mockCombinator = () => jest.fn((..._args: any[]) => createMockType());
export const object = jest.fn((props: any) => createMockType(props));
export const createType = mockCombinator();
export const brand = mockCombinator();
export const transform = mockCombinator();
export const array = mockCombinator();
export const record = mockCombinator();
export const union = mockCombinator();
export const discriminatedUnion = mockCombinator();
export const literal = mockCombinator();
export const optional = mockCombinator();
export const undefinedOr = mockCombinator();
export const withDefault = mockCombinator();
export const templateLiteral = mockCombinator();
export const regex = mockCombinator();
export const minLength = mockCombinator();
export const maxLength = mockCombinator();
export const startsWith = mockCombinator();
export const greaterThan = mockCombinator();
export const greaterThanOrEqualTo = mockCombinator();
export const lessThanOrEqualTo = mockCombinator();
export const nonNegative = mockCombinator();
export const ok = jest.fn((value?: any) => ({ ok: true, value }));
export const err = jest.fn((error: any) => ({ ok: false, error }));
export const getOrThrow = jest.fn((result: any) => {
    if (!result.ok) throw result.error;

    return result.value;
});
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
export const nullOr = mockCombinator();
export const NonEmptyTrimmedString1000 = createMockType();
export const NonEmptyTrimmedString100 = createMockType();
export const String = createMockType();
export const Boolean = createMockType();
export const Number = createMockType();
export const Unknown = createMockType();
export const Null = createMockType();
export const Int = createMockType();
export const NonNegativeInt = createMockType();
export const NonNegativeNumber = createMockType();
export const PositiveNumber = createMockType();
export const FiniteNumber = createMockType();
export const FiniteNumberFromString = createMockType();
export const DateIsoFromRfc3339 = createMockType();
export const SqliteBoolean = jest.fn();
export const Nullable = jest.fn();
