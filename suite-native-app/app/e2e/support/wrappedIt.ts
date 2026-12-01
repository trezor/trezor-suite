import { format } from 'node:util';

import { TestMetadataInput } from '@trezor/e2e-utils';

import { writeMetadata } from './metadataIO';

type BaseItFn = (name: string, fn: jest.ProvidesCallback, timeout?: number) => void;
type BaseDescribeFn = (name: string, fn: jest.EmptyFunction) => void;

type EachCallback<T> = T extends readonly unknown[]
    ? (...args: T) => void | Promise<unknown>
    : (arg: T) => void | Promise<unknown>;

type WrappedItCallable = {
    (name: string, fn: jest.ProvidesCallback, timeout?: number): void;
    (
        name: string,
        metadata: Partial<TestMetadataInput>,
        fn: jest.ProvidesCallback,
        timeout?: number,
    ): void;
};

type WrappedEachFn = <T>(cases: readonly T[]) => {
    (name: string, fn: EachCallback<T>, timeout?: number): void;
    (
        name: string,
        metadata: Partial<TestMetadataInput>,
        fn: EachCallback<T>,
        timeout?: number,
    ): void;
};

type WrappedItVariant = WrappedItCallable & {
    each: WrappedEachFn;
};

type ItWithMetadataFn = WrappedItVariant & {
    skip: WrappedItVariant;
    only: WrappedItVariant;
    concurrent: WrappedItVariant;
};

type WrappedDescribeCallable = {
    (name: string, fn: jest.EmptyFunction): void;
    (name: string, metadata: Partial<TestMetadataInput>, fn: jest.EmptyFunction): void;
};

type DescribeWithMetadataFn = WrappedDescribeCallable & {
    skip: WrappedDescribeCallable;
    only: WrappedDescribeCallable;
};

const describeMetadataStack: Partial<TestMetadataInput>[] = [];

const resolveMetadata = (
    ownMetadata?: Partial<TestMetadataInput>,
): TestMetadataInput | undefined => {
    if (describeMetadataStack.length === 0 && !ownMetadata) {
        return undefined;
    }

    const merged: Partial<TestMetadataInput> = Object.assign(
        {},
        ...describeMetadataStack,
        ownMetadata,
    );

    if (!merged.stream) {
        return undefined;
    }

    return { ...merged, stream: merged.stream };
};

const resolvePath = (obj: Record<string, unknown>, keyPath: string): unknown =>
    keyPath.split('.').reduce<unknown>((acc, key) => {
        if (acc !== null && typeof acc === 'object' && key in acc) {
            return (acc as Record<string, unknown>)[key];
        }

        return undefined;
    }, obj);

const formatEachTitle = (template: string, row: unknown, index: number): string => {
    let title = template.replace(/[%$]#/g, String(index));

    if (row !== null && typeof row === 'object' && !Array.isArray(row)) {
        const record = row as Record<string, unknown>;
        title = title.replace(/\$(\w+(?:\.\w+)*)/g, (match, keyPath: string) => {
            const value = resolvePath(record, keyPath);

            return value === undefined ? match : String(value);
        });
    }

    if (/%[sidfjop%]/.test(title)) {
        const args = Array.isArray(row) ? row : [row];
        title = format(title.replace(/%p/g, '%o'), ...args);
    }

    return title;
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
        const fn = (hasOwnMetadata ? fnOrTimeout : metaOrFn) as jest.ProvidesCallback;
        const timeout = (hasOwnMetadata ? maybeTimeout : fnOrTimeout) as number | undefined;
        const resolvedMetadata = resolveMetadata(hasOwnMetadata ? metaOrFn : undefined);

        if (resolvedMetadata) {
            const testFilePath = expect.getState().testPath ?? '';
            writeMetadata(testFilePath, name, resolvedMetadata);
        }

        return baseIt(name, fn, timeout);
    };

const wrapEach =
    (wrappedItFn: WrappedItCallable): WrappedEachFn =>
    <T>(cases: readonly T[]) =>
    (
        name: string,
        metaOrFn: Partial<TestMetadataInput> | EachCallback<T>,
        fnOrTimeout?: EachCallback<T> | number,
        maybeTimeout?: number,
    ) => {
        const hasMetadata = typeof metaOrFn !== 'function';
        const metadata = hasMetadata ? metaOrFn : undefined;
        const fn = (hasMetadata ? fnOrTimeout : metaOrFn) as (...args: unknown[]) => unknown;
        const timeout = (hasMetadata ? maybeTimeout : fnOrTimeout) as number | undefined;

        cases.forEach((row, index) => {
            const title = formatEachTitle(name, row, index);
            const testFn = () => (Array.isArray(row) ? fn(...row) : fn(row));

            if (metadata) {
                wrappedItFn(title, metadata, testFn, timeout);
            } else {
                wrappedItFn(title, testFn, timeout);
            }
        });
    };

const wrapItVariant = (baseIt: BaseItFn): WrappedItVariant => {
    const wrapped = wrapItCallable(baseIt) as WrappedItVariant;
    wrapped.each = wrapEach(wrapped);

    return wrapped;
};

const wrapDescribeCallable =
    (baseDescribe: BaseDescribeFn): WrappedDescribeCallable =>
    (
        name: string,
        metaOrFn: Partial<TestMetadataInput> | jest.EmptyFunction,
        maybeFn?: jest.EmptyFunction,
    ) => {
        if (typeof metaOrFn === 'function') {
            return baseDescribe(name, metaOrFn);
        }

        const fn = maybeFn!;

        return baseDescribe(name, () => {
            describeMetadataStack.push(metaOrFn);
            try {
                fn();
            } finally {
                describeMetadataStack.pop();
            }
        });
    };

const wrappedIt = wrapItVariant(globalThis.it.bind(globalThis)) as ItWithMetadataFn;
wrappedIt.skip = wrapItVariant(globalThis.it.skip.bind(globalThis.it));
wrappedIt.only = wrapItVariant(globalThis.it.only.bind(globalThis.it));
wrappedIt.concurrent = wrapItVariant(globalThis.it.concurrent.bind(globalThis.it));

const wrappedDescribe = wrapDescribeCallable(
    globalThis.describe.bind(globalThis),
) as DescribeWithMetadataFn;
wrappedDescribe.skip = wrapDescribeCallable(globalThis.describe.skip.bind(globalThis.describe));
wrappedDescribe.only = wrapDescribeCallable(globalThis.describe.only.bind(globalThis.describe));

export const it: ItWithMetadataFn = wrappedIt;
export const describe: DescribeWithMetadataFn = wrappedDescribe;
