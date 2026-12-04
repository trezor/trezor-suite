import { anyOf, sortByScore } from './coinselectUtils';
import { accumulative } from './inputs/accumulative';
import { branchAndBound } from './inputs/branchAndBound';
import { split } from './outputs/split';
import { tryConfirmed } from './tryconfirmed';
import { type CoinSelectInput, type CoinSelectRequest, type CoinSelectResult } from '../types';

// Re-running selection can pull in another address, whose siblings then need the same treatment.
// In practice this settles immediately; the cap only stops a pathological input set from looping.
const MAX_CONSOLIDATION_PASSES = 3;

const getSpentAddresses = (inputs: CoinSelectInput[]) =>
    new Set(inputs.map(input => input.address).filter(address => address !== undefined));

/**
 * Spends every utxo of an address as soon as any one of them is spent.
 *
 * Signing an input publishes that address's public key, so any coin left behind on it loses the
 * protection of the address hash. Consolidating keeps a transaction from creating that situation,
 * and empties addresses that are already exposed. It costs the fee of the extra inputs.
 */
const consolidateSpentAddresses = (
    result: CoinSelectResult,
    inputs: CoinSelectInput[],
    outputs: CoinSelectRequest['outputs'],
    feeRate: number,
    options: Omit<CoinSelectRequest, 'inputs' | 'outputs' | 'feeRate'>,
): CoinSelectResult => {
    let consolidated = result;

    for (let pass = 0; pass < MAX_CONSOLIDATION_PASSES; pass++) {
        const selected = consolidated.inputs;
        if (!selected) {
            return consolidated;
        }

        const spentAddresses = getSpentAddresses(selected);
        const selectedIndexes = new Set(selected.map(input => input.i));
        const hasUnspentSibling = inputs.some(
            input =>
                input.address !== undefined &&
                spentAddresses.has(input.address) &&
                !selectedIndexes.has(input.i),
        );

        if (!hasUnspentSibling) {
            return consolidated;
        }

        const withSiblingsRequired = inputs.map(input =>
            input.address !== undefined && spentAddresses.has(input.address)
                ? { ...input, required: true }
                : input,
        );

        const algorithm = tryConfirmed(anyOf([branchAndBound, accumulative]), options);
        const next = algorithm(withSiblingsRequired, outputs, feeRate, options);

        // Dust siblings can cost more than they bring in; keep the result that worked.
        if (!next.inputs) {
            return consolidated;
        }

        consolidated = next;
    }

    return consolidated;
};

export function coinselect({ inputs, outputs, feeRate, ...options }: CoinSelectRequest) {
    if (options.sendMaxOutputIndex >= 0) {
        // Send-max already spends every candidate, so there is nothing left to consolidate.
        return split(inputs, outputs, feeRate, options);
    }

    const sortedInputs =
        options.sortingStrategy === 'none' ? inputs : inputs.sort(sortByScore(feeRate));

    const algorithm = tryConfirmed(anyOf([branchAndBound, accumulative]), options);
    const result = algorithm(sortedInputs, outputs, feeRate, options);

    if (!options.consolidateSpentAddresses) {
        return result;
    }

    return consolidateSpentAddresses(result, sortedInputs, outputs, feeRate, options);
}
