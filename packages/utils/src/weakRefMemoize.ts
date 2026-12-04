// Below this size a sweep would run on nearly every insert for little gain.
const MIN_SWEEP_SIZE = 64;

type Primitive = string | number | boolean | null | undefined;

/**
 * Returns one instance per key while something still holds it.
 * Released instances are dropped when the map doubles, so it costs O(1) amortized per insert.
 */
export const createWeakRefCache = <Value extends object>() => {
    const instancesByKey = new Map<string, WeakRef<Value>>();
    let sweepSize = MIN_SWEEP_SIZE;

    const sweepReleasedInstances = () => {
        instancesByKey.forEach((instance, key) => {
            if (instance.deref() === undefined) {
                instancesByKey.delete(key);
            }
        });
        sweepSize = Math.max(MIN_SWEEP_SIZE, instancesByKey.size * 2);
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
 * reselect's `weakMapMemoize` keeps every primitive argument in a plain `Map` for good;
 * this holds results through `WeakRef`, so memory follows what is still in use.
 * Only use it for results that a consumer or a selector result holds, as an unheld one is recreated.
 */
export const weakRefMemoize = <Args extends readonly Primitive[], Value extends object>(
    func: (...args: Args) => Value,
): ((...args: Args) => Value) => {
    const getInstance = createWeakRefCache<Value>();

    return (...args: Args) => getInstance(toKey(args), () => func(...args));
};
