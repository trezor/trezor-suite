import { useId, useState } from 'react';

import styled from 'styled-components';

import { AssetItem } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Column, Input, Modal, Paragraph, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { ReceiveStepBody } from './ReceiveStepBody';
import { matchesReceiveSearch } from './receiveNotices';
import { type ReceiveChoice } from './receiveTypes';
import { type MultichainAsset } from '../multichainAccounts/multichainAccountTypes';
import { ListIncompleteNote } from '../status/ListIncompleteNote';

const SEARCH_THRESHOLD = 8;

// Announces how a search went. It is there before the text is, which is what makes a screen
// reader say it, and takes no room of its own.
const Status = styled.div`
    display: contents;
`;

const OtherNetworks = styled.div`
    display: flex;
    flex-direction: column;
    gap: 4px;
`;

type ReceiveAssetStepProps = {
    /** What the account holds. */
    assets: readonly MultichainAsset[];
    /** Networks the account has an address on but holds nothing on yet. */
    emptyNetworkSymbols: readonly NetworkSymbol[];
    /** Networks the account could receive on once they are added to it. */
    missingNetworkSymbols: readonly NetworkSymbol[];
    onSelect: (choice: ReceiveChoice) => void;
    onBack?: () => void;
    onClose: () => void;
};

/**
 * What to receive: something the account already holds, the coin of a network it is on, or the
 * coin of a network it is not on yet, which is then added to the account.
 */
export const ReceiveAssetStep = ({
    assets,
    emptyNetworkSymbols,
    missingNetworkSymbols,
    onSelect,
    onBack,
    onClose,
}: ReceiveAssetStepProps) => {
    const [query, setQuery] = useState('');
    const { translationString } = useTranslation();
    const titleId = useId();
    const otherNetworksId = useId();

    const isSearchShown =
        assets.length + emptyNetworkSymbols.length + missingNetworkSymbols.length >
        SEARCH_THRESHOLD;
    const matchesNetwork = (networkSymbol: NetworkSymbol) => {
        const { name, displaySymbol } = getNetwork(networkSymbol);

        return matchesReceiveSearch(query, [name, displaySymbol]);
    };
    const shownAssets = assets.filter(
        asset =>
            matchesNetwork(asset.networkSymbol) ||
            matchesReceiveSearch(query, [asset.tokenName, asset.tokenSymbol]),
    );
    const shownEmptyNetworks = emptyNetworkSymbols.filter(matchesNetwork);
    const shownMissingNetworks = missingNetworkSymbols.filter(matchesNetwork);
    const hasNoMatch =
        shownAssets.length + shownEmptyNetworks.length + shownMissingNetworks.length === 0;

    return (
        <Modal
            heading={
                <span id={titleId}>
                    <Translation id="TR_NS_CHOOSE_ASSET" />
                </span>
            }
            onCancel={onClose}
            onBackClick={onBack}
            data-testid="@north-star/flow-picker/assets"
        >
            <ReceiveStepBody labelledBy={titleId}>
                <ListIncompleteNote />
                {isSearchShown && (
                    <Input
                        value={query}
                        size="small"
                        aria-label={translationString('TR_NS_RECEIVE_SEARCH')}
                        placeholder={translationString('TR_NS_RECEIVE_SEARCH')}
                        onChange={event => setQuery(event.target.value)}
                        data-testid="@north-star/receive/search"
                    />
                )}
                <Status role="status">
                    {hasNoMatch && (
                        <Paragraph typographyStyle="body-md" color="contentSecondary">
                            <Translation
                                id={
                                    query === ''
                                        ? 'TR_NS_NO_NETWORKS_YET'
                                        : 'TR_NS_RECEIVE_NO_MATCH'
                                }
                            />
                        </Paragraph>
                    )}
                </Status>
                {shownAssets.length + shownEmptyNetworks.length > 0 && (
                    <Column gap={4} alignItems="stretch">
                        {shownAssets.map(asset => (
                            <AssetItem
                                key={asset.key}
                                networkSymbol={asset.networkSymbol}
                                contractAddress={asset.contractAddress}
                                balance={{
                                    cryptoAmount: asset.amount,
                                    fiatAmount:
                                        asset.fiatValue === undefined
                                            ? null
                                            : asBaseCurrencyAmount(asset.fiatValue),
                                }}
                                onClick={() =>
                                    onSelect({
                                        kind: 'asset',
                                        networkSymbol: asset.networkSymbol,
                                        contractAddress: asset.contractAddress,
                                    })
                                }
                                data-testid={`@north-star/receive/asset/${asset.networkSymbol}/${asset.contractAddress ?? 'coin'}`}
                            />
                        ))}
                        {shownEmptyNetworks.map(networkSymbol => (
                            <AssetItem
                                key={networkSymbol}
                                networkSymbol={networkSymbol}
                                onClick={() =>
                                    onSelect({
                                        kind: 'asset',
                                        networkSymbol,
                                        contractAddress: undefined,
                                    })
                                }
                                data-testid={`@north-star/receive/asset/${networkSymbol}/coin`}
                            />
                        ))}
                    </Column>
                )}
                {shownMissingNetworks.length > 0 && (
                    <OtherNetworks role="group" aria-labelledby={otherNetworksId}>
                        <Text typographyStyle="body-sm" color="contentSecondary">
                            <span id={otherNetworksId}>
                                <Translation id="TR_NS_RECEIVE_OTHER_NETWORKS" />
                            </span>
                        </Text>
                        {shownMissingNetworks.map(networkSymbol => (
                            <AssetItem
                                key={networkSymbol}
                                networkSymbol={networkSymbol}
                                onClick={() => onSelect({ kind: 'network', networkSymbol })}
                                data-testid={`@north-star/receive/network/${networkSymbol}`}
                            />
                        ))}
                    </OtherNetworks>
                )}
            </ReceiveStepBody>
        </Modal>
    );
};
