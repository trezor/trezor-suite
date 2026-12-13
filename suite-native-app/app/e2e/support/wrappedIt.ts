import { expect as jestExpect } from '@jest/globals';

import { TestMetadataInput } from '@trezor/e2e-utils';

import { writeMetadata } from './metadataIO';

type BaseItFn = (name: string, fn: jest.ProvidesCallback, timeout?: number) => void;
type BaseDescribeFn = (name: string, fn: jest.EmptyFunction) => void;

type WrappedItCallable = {
    (name: string, fn: jest.ProvidesCallback, timeout?: number): void;
    (
        name: string,
        metadata: Partial<TestMetadataInput>,
        fn: jest.ProvidesCallback,
        timeout?: number,
    ): void;
};

type WrappedEachTestFn<TFn> = {
    (name: string, fn: TFn, timeout?: number): void;
    (name: string, metadata: Partial<TestMetadataInput>, fn: TFn, timeout?: number): void;
};

type WrappedEachFn = {
    <T extends unknown[] | [unknown]>(
        cases: readonly T[],
    ): WrappedEachTestFn<(...args: T) => void | Promise<unknown>>;
    <T extends readonly unknown[] | readonly [unknown]>(
        cases: readonly T[],
    ): WrappedEachTestFn<(...args: T) => void | Promise<unknown>>;
    <T>(
        cases: readonly T[],
    ): WrappedEachTestFn<(arg: T, done: jest.DoneCallback) => void | Promise<unknown>>;
    (
        strings: TemplateStringsArray,
        ...placeholders: unknown[]
    ): WrappedEachTestFn<
        (arg: Record<string, unknown>, done: jest.DoneCallback) => void | Promise<unknown>
    >;
};

type WrappedItVariant = WrappedItCallable & {
    each: WrappedEachFn;
};

type ItConcurrentWithMetadata = WrappedItVariant & {
    only: WrappedItVariant;
    skip: WrappedItVariant;
};

type ItWithMetadataFn = WrappedItVariant & {
    skip: WrappedItVariant;
    only: WrappedItVariant;
    concurrent: ItConcurrentWithMetadata;
};

type WrappedDescribeCallable = {
    (name: string, fn: jest.EmptyFunction): void;
    (name: string, metadata: Partial<TestMetadataInput>, fn: jest.EmptyFunction): void;
};

type DescribeWithMetadataFn = WrappedDescribeCallable & {
    skip: WrappedDescribeCallable;
    only: WrappedDescribeCallable;
};

type DescribeContextEntry = {
    title: string;
    metadata?: Partial<TestMetadataInput>;
};

type CircusTestEntry = {
    name: string;
};

type CircusDescribeBlock = {
    name: string;
    parent?: CircusDescribeBlock;
    tests: CircusTestEntry[];
};

type CircusState = {
    currentDescribeBlock?: CircusDescribeBlock;
};

const ROOT_DESCRIBE_BLOCK_NAME = 'ROOT_DESCRIBE_BLOCK';
const describeStack: DescribeContextEntry[] = [];

// Read jest-circus's active describe block from global state so metadata keys match Jest's
// fullName even when plain global describe blocks are nested with wrapped ones.
const getCurrentDescribeBlock = (): CircusDescribeBlock | undefined => {
    const stateSymbol = Object.getOwnPropertySymbols(globalThis).find(
        symbol => symbol.description === 'JEST_STATE_SYMBOL',
    );

    if (!stateSymbol) {
        return undefined;
    }

    const state = (globalThis as Record<symbol, unknown>)[stateSymbol] as CircusState | undefined;

    return state?.currentDescribeBlock;
};

const getAncestorTitles = (): string[] => {
    const block = getCurrentDescribeBlock();

    if (!block) {
        return describeStack.map(entry => entry.title);
    }

    const titles: string[] = [];
    let current: CircusDescribeBlock | undefined = block;

    while (current && current.name !== ROOT_DESCRIBE_BLOCK_NAME) {
        titles.push(current.name);
        current = current.parent;
    }

    return titles.reverse();
};

const resolveTestKeyTitle = (testTitle: string): string => {
    const ancestors = getAncestorTitles();

    return ancestors.length > 0 ? `${ancestors.join(' ')} ${testTitle}` : testTitle;
};

const getTestFilePath = (testName: string): string => {
    // Use @jest/globals expect because Detox replaces global expect with its element matcher.
    const { testPath } = jestExpect.getState();

    if (!testPath) {
        throw new Error(`Cannot determine test file path for "${testName}".`);
    }

    return testPath;
};

const resolveMetadata = (
    ownMetadata: Partial<TestMetadataInput> | undefined,
    testName: string,
): TestMetadataInput | undefined => {
    const hasMetadata =
        ownMetadata !== undefined || describeStack.some(entry => entry.metadata !== undefined);

    if (!hasMetadata) {
        return undefined;
    }

    const merged: Partial<TestMetadataInput> = Object.assign(
        {},
        ...describeStack.map(entry => entry.metadata),
        ownMetadata,
    );

    if (!merged.stream) {
        throw new Error(
            `Test "${testName}" defines metadata without a required "stream" (set it on the test or an enclosing describe).`,
        );
    }

    return { ...merged, stream: merged.stream };
};

const wrapItCallable =
    (baseIt: BaseItFn): WrappedItCallable =>
    (
        name: string,
        metaOrFn: Partial<TestMetadataInput> | jest.ProvidesCallback,
        fnOrTimeout?: jest.ProvidesCallback | number,
        maybeTimeout?: number,
    ) => {
        const hasOwnMetadata = typeof metaOrFn !== 'function';
        const fn = hasOwnMetadata ? fnOrTimeout : metaOrFn;
        const timeout = (hasOwnMetadata ? maybeTimeout : fnOrTimeout) as number | undefined;

        if (typeof fn !== 'function') {
            throw new Error(`it("${name}") requires a callback function.`);
        }

        const resolvedMetadata = resolveMetadata(hasOwnMetadata ? metaOrFn : undefined, name);

        baseIt(name, fn, timeout);

        if (resolvedMetadata) {
            writeMetadata(getTestFilePath(name), resolveTestKeyTitle(name), resolvedMetadata);
        }
    };

const wrapEach =
    (baseEach: jest.Each): WrappedEachFn =>
    (...tableArgs: unknown[]) =>
    (
        name: string,
        metaOrFn: Partial<TestMetadataInput> | ((...args: never[]) => void | Promise<unknown>),
        fnOrTimeout?: ((...args: never[]) => void | Promise<unknown>) | number,
        maybeTimeout?: number,
    ) => {
        const hasOwnMetadata = typeof metaOrFn !== 'function';
        const fn = hasOwnMetadata ? fnOrTimeout : metaOrFn;
        const timeout = (hasOwnMetadata ? maybeTimeout : fnOrTimeout) as number | undefined;

        if (typeof fn !== 'function') {
            throw new Error(`it.each("${name}") requires a callback function.`);
        }

        const resolvedMetadata = resolveMetadata(hasOwnMetadata ? metaOrFn : undefined, name);
        const currentBlock = getCurrentDescribeBlock();
        const beforeCount = currentBlock?.tests.length ?? 0;

        const registerEach = (
            baseEach as (
                ...args: unknown[]
            ) => (
                testName: string,
                testFn: (...args: unknown[]) => unknown,
                testTimeout?: number,
            ) => void
        )(...tableArgs);

        registerEach(name, fn as (...args: unknown[]) => unknown, timeout);

        if (resolvedMetadata) {
            if (!currentBlock) {
                throw new Error(
                    `Cannot read Jest describe block state to key metadata for it.each("${name}").`,
                );
            }

            const addedTests = currentBlock.tests.slice(beforeCount);
            const testFilePath = getTestFilePath(name);

            for (const testEntry of addedTests) {
                writeMetadata(testFilePath, resolveTestKeyTitle(testEntry.name), resolvedMetadata);
            }
        }
    };

const wrapItVariant = (baseIt: BaseItFn, baseEach: jest.Each): WrappedItVariant => {
    const wrapped = wrapItCallable(baseIt) as WrappedItVariant;
    wrapped.each = wrapEach(baseEach);

    return wrapped;
};

const wrapDescribeCallable =
    (baseDescribe: BaseDescribeFn): WrappedDescribeCallable =>
    (
        name: string,
        metaOrFn: Partial<TestMetadataInput> | jest.EmptyFunction,
        maybeFn?: jest.EmptyFunction,
    ) => {
        const hasMetadata = typeof metaOrFn !== 'function';
        const metadata = hasMetadata ? metaOrFn : undefined;
        const fn = hasMetadata ? maybeFn : metaOrFn;

        if (typeof fn !== 'function') {
            throw new Error(`describe("${name}") requires a callback function.`);
        }

        return baseDescribe(name, () => {
            describeStack.push({ title: name, metadata });
            try {
                return fn();
            } finally {
                describeStack.pop();
            }
        });
    };

const wrappedIt = wrapItVariant(globalThis.it, globalThis.it.each) as ItWithMetadataFn;
wrappedIt.skip = wrapItVariant(globalThis.it.skip, globalThis.it.skip.each);
wrappedIt.only = wrapItVariant(globalThis.it.only, globalThis.it.only.each);

const wrappedConcurrent = wrapItVariant(
    globalThis.it.concurrent,
    globalThis.it.concurrent.each,
) as ItConcurrentWithMetadata;
wrappedConcurrent.only = wrapItVariant(
    globalThis.it.concurrent.only,
    globalThis.it.concurrent.only.each,
);
wrappedConcurrent.skip = wrapItVariant(
    globalThis.it.concurrent.skip,
    globalThis.it.concurrent.skip.each,
);
wrappedIt.concurrent = wrappedConcurrent;

const wrappedDescribe = wrapDescribeCallable(globalThis.describe) as DescribeWithMetadataFn;
wrappedDescribe.skip = wrapDescribeCallable(globalThis.describe.skip);
wrappedDescribe.only = wrapDescribeCallable(globalThis.describe.only);

export const it: ItWithMetadataFn = wrappedIt;
export const describe: DescribeWithMetadataFn = wrappedDescribe;
