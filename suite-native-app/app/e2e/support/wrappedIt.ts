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

type DescribeContextEntry = {
    title: string;
    metadata?: Partial<TestMetadataInput>;
};

const describeStack: DescribeContextEntry[] = [];

const resolveMetadata = (
    ownMetadata?: Partial<TestMetadataInput>,
): TestMetadataInput | undefined => {
    const hasInherited = describeStack.some(entry => entry.metadata !== undefined);

    if (!hasInherited && !ownMetadata) {
        return undefined;
    }

    const merged: Partial<TestMetadataInput> = Object.assign(
        {},
        ...describeStack.map(entry => entry.metadata),
        ownMetadata,
    );

    if (!merged.stream) {
        return undefined;
    }

    return { ...merged, stream: merged.stream };
};

const resolveTestKeyTitle = (testTitle: string): string =>
    describeStack.length > 0
        ? `${describeStack.map(entry => entry.title).join(' ')} ${testTitle}`
        : testTitle;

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

    const placeholderCount = (title.match(/%(?!%)[sidfjop]/g) ?? []).length;

    if (placeholderCount > 0 || title.includes('%%')) {
        const args = Array.isArray(row) ? row : [row];
        title = format(title.replace(/%p/g, '%o'), ...args.slice(0, placeholderCount));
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
            writeMetadata(testFilePath, resolveTestKeyTitle(name), resolvedMetadata);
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
        const hasMetadata = typeof metaOrFn !== 'function';
        const metadata = hasMetadata ? metaOrFn : undefined;
        const fn = hasMetadata ? maybeFn! : metaOrFn;

        return baseDescribe(name, () => {
            describeStack.push({ title: name, metadata });
            try {
                return fn();
            } finally {
                describeStack.pop();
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
