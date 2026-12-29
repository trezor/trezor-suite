import { type bech32, type bech32m } from '@scure/base';

export const stacksEqual = (a: Buffer[], b: Buffer[]) =>
    a.length === b.length && a.every((x, i) => x.equals(b[i]!));

export const decodeBech32Address = (encoding: typeof bech32 | typeof bech32m, address: string) => {
    const result = encoding.decode(address as `${string}1${string}`);
    const version = result.words.shift();
    const data = encoding.fromWords(result.words);

    return {
        version,
        prefix: result.prefix,
        data: Buffer.from(data),
    };
};
