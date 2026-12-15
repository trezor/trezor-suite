import { useMemo } from 'react';

import { Translation } from '@suite/intl';
import { type NetworkSymbolExtended } from '@suite-common/wallet-config';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { createAccountKey } from '@suite-common/wallet-types';
import { partitionChangeOutputs } from '@suite-common/wallet-utils';
import { Column, Icon, InfoSegments, Row, Text } from '@trezor/components';
import { ArrowRightIcon } from '@trezor/icons';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { type IODetailsType } from './IODetailsType';
import { type AddressOwnership, IOItem } from './IOItem';
import { IOOwnOutputLabel } from './IOOwnOutputLabel';

export type IOGroupProps = {
    tx: WalletAccountTransaction;
    tokenSymbol?: NetworkSymbolExtended;
    contractAddress?: string;
    inputs: IODetailsType[];
    outputs: IODetailsType[];
    hasHeadings?: boolean;
    isUtxoBased?: boolean;
    isPhishingTransaction?: boolean;
};

export const IOGroup = ({
    tx,
    tokenSymbol,
    contractAddress,
    inputs,
    outputs,
    hasHeadings = true,
    isUtxoBased = false,
    isPhishingTransaction,
}: IOGroupProps) => {
    const accountKey = createAccountKey({
        accountDescriptor: tx.descriptor,
        networkSymbol: tx.symbol,
        deviceStaticSessionId: tx.deviceState,
    });
    const account = useSelector(state => selectAccountByKey(state, accountKey));
    const accountAddresses = account?.addresses;
    const accountDescriptor = account?.descriptor;

    const displaySymbol = tokenSymbol ?? tx.symbol;

    const ownershipByAddress = useMemo(() => {
        if (!accountAddresses) return undefined;

        const ownership = new Map<string, AddressOwnership>();
        accountAddresses.used.forEach(({ address }) => ownership.set(address, 'own'));
        accountAddresses.unused.forEach(({ address }) => ownership.set(address, 'own'));
        accountAddresses.change.forEach(({ address }) => ownership.set(address, 'change'));

        return ownership;
    }, [accountAddresses]);

    // Change counts only on an output; spent as an input it is just one of the account's addresses.
    // Address-based accounts have no change chain and need case-insensitive matching (EIP-55).
    const getOwnership = (address?: string, isOutput = false) => {
        if (!address) return undefined;

        if (!ownershipByAddress) {
            return address.toLowerCase() === accountDescriptor?.toLowerCase() ? 'own' : undefined;
        }

        const ownership = ownershipByAddress.get(address);

        return ownership === 'change' && !isOutput ? 'own' : ownership;
    };

    const anonymitySet = accountAddresses?.anonymitySet;
    const hasInputs = !!inputs?.length;
    const hasOutputs = !!outputs?.length;

    // Change is what pays to the change chain of the account, and nothing else. It gets a group of
    // its own, so the outputs the user meant to pay are not mixed with what came back.
    const { nonChangeOutputs, changeOutputs } = partitionChangeOutputs({
        accountAddresses,
        outputs: outputs ?? [],
    });
    // Only the outputs of the transaction itself, the groups under a heading, have an output index
    // a label hangs on. The internal and token transfers listed without one do not.
    const areOutputsLabelled = hasHeadings;
    const outputGroups = [
        { id: 'outputs', heading: 'TR_OUTPUTS', items: nonChangeOutputs },
        { id: 'change', heading: 'TR_TX_CHANGE_OUTPUTS', items: changeOutputs },
    ] as const;

    if (!hasInputs && !hasOutputs) return null;

    return (
        <Row gap={64} alignItems="stretch" justifyContent="space-between">
            {hasInputs && (
                <Column width="40%" flex="0 0 40%" gap={8}>
                    {hasHeadings && (
                        <InfoSegments
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                        >
                            <Text typographyStyle="body-sm-strong" intent="neutral">
                                <Translation id="TR_INPUTS" />
                            </Text>
                            {isUtxoBased && inputs.length}
                        </InfoSegments>
                    )}

                    {inputs.map(input => (
                        <IOItem
                            key={`input-${input.n}`}
                            anonymitySet={anonymitySet}
                            networkSymbol={tx.symbol}
                            symbol={displaySymbol}
                            contractAddress={contractAddress}
                            value={input.addresses?.[0]}
                            amount={input.value}
                            isPhishingTransaction={isPhishingTransaction}
                            ownership={getOwnership(input.addresses?.[0])}
                        />
                    ))}
                </Column>
            )}
            {hasInputs && hasOutputs && (
                <Row alignSelf="center">
                    <Icon as={ArrowRightIcon} size={16} intent="neutral" priority="secondary" />
                </Row>
            )}
            {hasOutputs && (
                <Column width="40%" flex="0 0 40%" gap={8}>
                    {outputGroups.map(
                        ({ id, heading, items }) =>
                            items.length > 0 && (
                                <Column key={id} gap={8} data-testid={`@tx-detail/io/${id}`}>
                                    {hasHeadings && (
                                        <InfoSegments
                                            typographyStyle="body-sm"
                                            intent="neutral"
                                            priority="secondary"
                                        >
                                            <Text typographyStyle="body-sm-strong" intent="neutral">
                                                <Translation id={heading} />
                                            </Text>
                                            {isUtxoBased && items.length}
                                        </InfoSegments>
                                    )}
                                    {items.map(output => {
                                        const ownership = getOwnership(output.addresses?.[0], true);

                                        return (
                                            <IOItem
                                                key={`output-${output.n}`}
                                                anonymitySet={anonymitySet}
                                                networkSymbol={tx.symbol}
                                                symbol={displaySymbol}
                                                contractAddress={contractAddress}
                                                value={output.addresses?.[0]}
                                                amount={output.value}
                                                isPhishingTransaction={isPhishingTransaction}
                                                ownership={ownership}
                                                // An output to the account itself is told apart
                                                // by its label and its address in full.
                                                isAddressFull={ownership !== undefined}
                                                label={
                                                    areOutputsLabelled &&
                                                    ownership !== undefined &&
                                                    output.addresses !== undefined ? (
                                                        <IOOwnOutputLabel
                                                            accountKey={accountKey}
                                                            txid={tx.txid}
                                                            deviceStaticSessionId={tx.deviceState}
                                                            outputIndex={output.n}
                                                            addresses={output.addresses}
                                                        />
                                                    ) : undefined
                                                }
                                            />
                                        );
                                    })}
                                </Column>
                            ),
                    )}
                </Column>
            )}
        </Row>
    );
};
