import { type BigNumber } from './bigNumber';
import { createWeakRefCache } from './weakRefMemoize';

/**
 * Returns one shared instance per distinct value, so a selector computing a new BigNumber gives
 * `useSelector` the same reference while the value is unchanged.
 *
 * Instances are held through `WeakRef` and released once nothing uses them, so retention follows
 * what is actually rendered. Memoizing on the inputs instead does not fit a selector shared by many
 * callers with different arguments:
 * - `weakMapMemoize` holds primitive arguments (amounts, rates) in a plain `Map`, keeping every
 *   input ever seen.
 * - `lruMemoize` keeps the last `maxSize` inputs. Once more distinct values are rendered at once,
 *   it evicts ones still in use and returns new instances again; its lookup is also a linear scan.
 */
export const createStableBigNumbers = <Value extends BigNumber>() => {
    const getInstance = createWeakRefCache<Value>();

    return (value: Value): Value => getInstance(value.toFixed(), () => value);
};
