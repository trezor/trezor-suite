import { type Account } from '@suite-common/wallet-types';

type AccountAddresses = Account['addresses'];

type OutputWithAddresses = {
    addresses?: string[];
};

/**
 * Whether an address is on the change chain of the account. This is the one rule for what counts
 * as change. An account with a single address (EVM, Solana, XRP) has no change chain.
 */
export const isChangeAddress = (
    accountAddresses: AccountAddresses,
    address: string | undefined,
): boolean =>
    address !== undefined && !!accountAddresses?.change.some(change => change.address === address);

/** Whether an output of a transaction pays to the change chain of the account. */
export const isChangeOutput = (accountAddresses: AccountAddresses, output: OutputWithAddresses) =>
    !!output.addresses?.some(address => isChangeAddress(accountAddresses, address));

export type PartitionChangeOutputsParams<TOutput extends OutputWithAddresses> = {
    accountAddresses: AccountAddresses;
    outputs: readonly TOutput[];
};

/** Splits outputs into those that are not change and those that are, each in the output order. */
export const partitionChangeOutputs = <TOutput extends OutputWithAddresses>({
    accountAddresses,
    outputs,
}: PartitionChangeOutputsParams<TOutput>) => {
    // The set makes this linear: a coinjoin has hundreds of outputs and an account as many
    // change addresses.
    const changeAddresses = new Set(accountAddresses?.change.map(({ address }) => address));
    const isChange = (output: TOutput) =>
        !!output.addresses?.some(address => changeAddresses.has(address));

    return {
        nonChangeOutputs: outputs.filter(output => !isChange(output)),
        changeOutputs: outputs.filter(isChange),
    };
};
