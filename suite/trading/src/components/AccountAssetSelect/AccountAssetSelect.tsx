import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import { type AccountAssetSelection } from '@suite/account';
import { setConnectionModal } from '@suite/device';
import { Translation, type TranslationKey } from '@suite/intl';
import { openModal } from '@suite/modal';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsAnyNetworkEnabled } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { AccountAssetSelectModal } from './AccountAssetSelectModal';
import { AssetLabel } from '../AssetSelect/AssetLabel';
import { AssetSelectButton } from '../AssetSelect/AssetSelectButton';
import { type AssetSelectOption } from '../AssetSelect/assetSelectTypes';

type AccountAssetSelectProps = {
    networkSymbol: NetworkSymbol | undefined;
    contractAddress: AssetSelectOption['contractAddress'];
    onSelect: (selection: AccountAssetSelection) => void;
    supportedCryptoIds: CryptoId[];
    label: TranslationKey;
    placeholder: TranslationKey;
    isLoading: boolean;
};

export const AccountAssetSelect = ({
    networkSymbol,
    contractAddress,
    onSelect,
    supportedCryptoIds,
    label,
    placeholder,
    isLoading,
}: AccountAssetSelectProps) => {
    const { dispatch } = useServices(injectDispatch);
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const hasEnabledNetworks = useSelector(selectIsAnyNetworkEnabled);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleOpen = () => {
        if (!hasEnabledNetworks) {
            dispatch(openModal({ type: 'activate-assets' }));

            return;
        }

        if (!staticSessionId) {
            dispatch(setConnectionModal(true));

            return;
        }

        setIsModalOpen(true);
    };

    return (
        <>
            <AssetSelectButton
                isLoading={isLoading}
                onClick={handleOpen}
                data-testid="@trading/sell/asset-picker"
            >
                {networkSymbol ? (
                    <AssetLabel networkSymbol={networkSymbol} contractAddress={contractAddress} />
                ) : (
                    <Translation id={placeholder} />
                )}
            </AssetSelectButton>
            {isModalOpen && (
                <AccountAssetSelectModal
                    supportedCryptoIds={supportedCryptoIds}
                    heading={label}
                    onSelect={onSelect}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
        </>
    );
};
