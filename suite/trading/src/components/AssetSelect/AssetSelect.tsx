import { useState } from 'react';

import { type CryptoId } from 'invity-api';

import { type TranslationKey } from '@suite/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetLabel } from './AssetLabel';
import { AssetSelectButton } from './AssetSelectButton';
import { AssetSelectModal } from './AssetSelectModal';
import { type AssetSelectOption } from './assetSelectTypes';

type AssetSelectProps = {
    networkSymbol: NetworkSymbol | undefined;
    contractAddress: AssetSelectOption['contractAddress'];
    onChange: (cryptoId: CryptoId) => void;
    supportedCryptoIds: CryptoId[];
    label: TranslationKey;
    isLoading: boolean;
    isDisabled: boolean;
    'data-testid'?: string;
};

export const AssetSelect = ({
    networkSymbol,
    contractAddress,
    onChange,
    supportedCryptoIds,
    label,
    isLoading,
    isDisabled,
    'data-testid': dataTestId,
}: AssetSelectProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <AssetSelectButton
                isDisabled={isDisabled}
                isLoading={isLoading}
                onClick={() => setIsModalOpen(true)}
                data-testid={dataTestId}
            >
                {networkSymbol && (
                    <AssetLabel networkSymbol={networkSymbol} contractAddress={contractAddress} />
                )}
            </AssetSelectButton>
            {isModalOpen && (
                <AssetSelectModal
                    supportedCryptoIds={supportedCryptoIds}
                    heading={label}
                    onSelect={option => onChange(option.id)}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
        </>
    );
};
