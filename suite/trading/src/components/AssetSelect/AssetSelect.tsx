import { useState } from 'react';

import { type CryptoId } from 'invity-api';

import { type TranslationKey } from '@suite/intl';
import { type TradeableAssetBalances, type TradeableAssetSearchIndex } from '@suite-common/trading';
import { Button } from '@trezor/components';
import { CaretDownIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetLabel } from './AssetLabel';
import { AssetSelectModal } from './AssetSelectModal';
import { type AssetSelectOption } from './assetSelectTypes';

type AssetSelectProps = {
    value: CryptoId | undefined;
    onChange: (cryptoId: CryptoId) => void;
    options: AssetSelectOption[];
    networks: NetworkSymbol[];
    searchIndex: TradeableAssetSearchIndex<AssetSelectOption>;
    balances: TradeableAssetBalances;
    label: TranslationKey;
    isLoading: boolean;
    isDisabled: boolean;
    'data-testid'?: string;
};

export const AssetSelect = ({
    value,
    onChange,
    options,
    networks,
    searchIndex,
    balances,
    label,
    isLoading,
    isDisabled,
    'data-testid': dataTestId,
}: AssetSelectProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const selectedOption = options.find(option => option.id === value);

    return (
        <>
            <Button
                intent="neutral"
                priority="secondary"
                iconRight={CaretDownIcon}
                isDisabled={isDisabled}
                isLoading={isLoading}
                onClick={() => setIsModalOpen(true)}
                flex="0 0 auto"
                data-testid={dataTestId}
            >
                {selectedOption && (
                    <AssetLabel
                        networkSymbol={selectedOption.networkSymbol}
                        contractAddress={selectedOption.contractAddress}
                    />
                )}
            </Button>
            {isModalOpen && (
                <AssetSelectModal
                    options={options}
                    networks={networks}
                    searchIndex={searchIndex}
                    balances={balances}
                    heading={label}
                    onSelect={option => onChange(option.id)}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
        </>
    );
};
