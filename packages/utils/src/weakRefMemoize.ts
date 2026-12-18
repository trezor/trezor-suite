// Below this size a sweep would run on nearly every insert for little gain.
const DEFAULT_MIN_SWEEP_SIZE = 64;

type Primitive = string | number | boolean | null | undefined;

export type WeakRefCacheOptions = {
    /**
     * Size below which released instances are not swept.
     * Above it the map is swept whenever it doubles, so this only bounds how many released keys a small cache keeps.
     */
    minSweepSize?: number;
};

/**
 * Returns one instance per key while something still holds it.
 * Released instances are dropped when the map doubles, so it costs O(1) amortized per insert.
 */
export const createWeakRefCache = <Value extends object>({
    minSweepSize = DEFAULT_MIN_SWEEP_SIZE,
}: WeakRefCacheOptions = {}) => {
    const instancesByKey = new Map<string, WeakRef<Value>>();
    let sweepSize = minSweepSize;

    const sweepReleasedInstances = () => {
        instancesByKey.forEach((instance, key) => {
            if (instance.deref() === undefined) {
                instancesByKey.delete(key);
            }
        });
        sweepSize = Math.max(minSweepSize, instancesByKey.size * 2);
    };

    return (key: string, createInstance: () => Value): Value => {
        const heldInstance = instancesByKey.get(key)?.deref();
        if (heldInstance !== undefined) {
            return heldInstance;
        }

        const instance = createInstance();
        instancesByKey.set(key, new WeakRef(instance));
        if (instancesByKey.size > sweepSize) {
            sweepReleasedInstances();
        }

        return instance;
    };
};

// Strings are quoted, so `null` and `'null'` get different keys.
const toKey = (args: readonly Primitive[]) =>
    args.map(arg => (typeof arg === 'string' ? JSON.stringify(arg) : String(arg))).join(',');

/**
 * Memoizes a function of primitive arguments and returns the same object while something holds it.
 * reselect's `weakMapMemoize` keeps primitive arguments in a plain `Map` as long as the object
 * argument before them, and for good when none comes first;
 * this holds results through `WeakRef`, so memory follows what is still in use.
 * Only use it for results that a consumer or a selector result holds, as an unheld one is recreated.
 */
export const weakRefMemoize = <Args extends readonly Primitive[], Value extends object>(
    func: (...args: Args) => Value,
    options?: WeakRefCacheOptions,
): ((...args: Args) => Value) => {
    const getInstance = createWeakRefCache<Value>(options);

    return (...args: Args) => getInstance(toKey(args), () => func(...args));
};
