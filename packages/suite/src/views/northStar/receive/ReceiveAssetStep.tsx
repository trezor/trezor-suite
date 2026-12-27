import { useState } from 'react';

import { AssetItem } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Column, Input, Modal, Paragraph, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { matchesReceiveSearch } from './receiveNotices';
import { type ReceiveChoice } from './receiveTypes';
import { type MultichainAsset } from '../multichainAccounts/multichainAccountTypes';

const SEARCH_THRESHOLD = 8;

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
            heading={<Translation id="TR_NS_CHOOSE_ASSET" />}
            onCancel={onClose}
            onBackClick={onBack}
            data-testid="@north-star/flow-picker/assets"
        >
            <Column gap={12} alignItems="stretch">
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
                {hasNoMatch && (
                    <Paragraph typographyStyle="body-md" color="contentSecondary">
                        <Translation
                            id={query === '' ? 'TR_NS_NO_NETWORKS_YET' : 'TR_NS_RECEIVE_NO_MATCH'}
                        />
                    </Paragraph>
                )}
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
                    <Column gap={4} alignItems="stretch">
                        <Text typographyStyle="body-sm" color="contentSecondary">
                            <Translation id="TR_NS_RECEIVE_OTHER_NETWORKS" />
                        </Text>
                        {shownMissingNetworks.map(networkSymbol => (
                            <AssetItem
                                key={networkSymbol}
                                networkSymbol={networkSymbol}
                                onClick={() => onSelect({ kind: 'network', networkSymbol })}
                                data-testid={`@north-star/receive/network/${networkSymbol}`}
                            />
                        ))}
                    </Column>
                )}
            </Column>
        </Modal>
    );
};
