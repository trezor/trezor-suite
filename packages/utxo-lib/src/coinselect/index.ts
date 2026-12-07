import { ZERO, anyOf, sortByScore, utxoScore } from './coinselectUtils';
import { accumulative } from './inputs/accumulative';
import { branchAndBound } from './inputs/branchAndBound';
import { split } from './outputs/split';
import { tryConfirmed } from './tryconfirmed';
import { type CoinSelectAlgorithm, type CoinSelectInput, type CoinSelectRequest } from '../types';

const getSpentAddresses = (inputs: CoinSelectInput[]) =>
    new Set(inputs.map(input => input.address).filter(address => address !== undefined));

/**
 * Spends every utxo of an address as soon as any one of them is spent.
 *
 * Signing an input publishes that address's public key, so any coin left behind on it loses the
 * protection of the address hash. Consolidating keeps a transaction from creating that situation,
 * and empties addresses that are already exposed. It costs the fee of the extra inputs.
 *
 * It wraps the algorithm inside `tryConfirmed`, so only siblings that the current confirmation
 * trial already allows are swept.
 */
const withSpentAddressConsolidation =
    (algorithm: CoinSelectAlgorithm): CoinSelectAlgorithm =>
    (inputs, outputs, feeRate, options) => {
        let consolidated = algorithm(inputs, outputs, feeRate, options);

        // Required inputs are always kept, so every pass that does not return adds at least one
        // input; the bound is never reached by a working algorithm, it only rules out a hang.
        for (let pass = 0; pass < inputs.length && consolidated.inputs; pass++) {
            const spentAddresses = getSpentAddresses(consolidated.inputs);
            const selectedIndexes = new Set(consolidated.inputs.map(input => input.i));
            // A sibling that costs more to spend than it holds is left behind.
            const isOnSpentAddress = (input: CoinSelectInput) =>
                input.address !== undefined &&
                spentAddresses.has(input.address) &&
                (selectedIndexes.has(input.i) || utxoScore(input, feeRate) > ZERO);

            if (!inputs.some(input => isOnSpentAddress(input) && !selectedIndexes.has(input.i))) {
                return consolidated;
            }

            const next = algorithm(
                inputs.map(input =>
                    isOnSpentAddress(input) ? { ...input, required: true } : input,
                ),
                outputs,
                feeRate,
                options,
            );

            // Siblings can still leave too little for the fee; keep the result that worked.
            if (!next.inputs) {
                return consolidated;
            }

            consolidated = next;
        }

        return consolidated;
    };

// Branch and bound orders by effective value and would pick a changeless set of protected coins
// over an exposed one, so it only gets to look at exposed coins when there are any. Required
// inputs must reach it untouched: it gives up on them and leaves them to accumulative.
// Sorting 'none' keeps the caller's order and so opts out of the exposure preference, as in
// `sortByScore`, which also counts a zero amount as not exposed.
const exposedFirstBranchAndBound: CoinSelectAlgorithm = (inputs, outputs, feeRate, options) => {
    const exposedInputs = inputs.filter(input => (input.exposedAddressValue ?? ZERO) > ZERO);
    const isRestricted =
        options.sortingStrategy !== 'none' &&
        exposedInputs.length > 0 &&
        !inputs.some(input => input.required);

    return branchAndBound(isRestricted ? exposedInputs : inputs, outputs, feeRate, options);
};

export function coinselect({ inputs, outputs, feeRate, ...options }: CoinSelectRequest) {
    if (options.sendMaxOutputIndex >= 0) {
        // Send-max already spends every candidate, so there is nothing left to consolidate.
        return split(inputs, outputs, feeRate, options);
    }

    const sortedInputs =
        options.sortingStrategy === 'none' ? inputs : inputs.sort(sortByScore(feeRate));

    const selection = anyOf([exposedFirstBranchAndBound, accumulative]);
    const algorithm = tryConfirmed(
        options.consolidateSpentAddresses ? withSpentAddressConsolidation(selection) : selection,
        options,
    );

    return algorithm(sortedInputs, outputs, feeRate, options);
}
