import { useState } from 'react';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getUnusedAddressFromAccount } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { isUtxoBased } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { ReceiveAccountModal } from './ReceiveAccountModal';
import { UtxoReceiveAddressModal } from './UtxoReceiveAddressModal';

interface ReceiveAddressModalProps {
    symbol: NetworkSymbol;
    onAddressSelect: (address: string) => void;
    onClose: () => void;
}

export const ReceiveAddressModal = ({
    symbol,
    onAddressSelect,
    onClose,
}: ReceiveAddressModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const activeWallet = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const [utxoAccount, setUtxoAccount] = useState<Account | null>(null);
    const [wallet, setWallet] = useState<TrezorDevice | undefined>(activeWallet);

    const handleOnAddressSelect = (address: string) => {
        onAddressSelect(address);
        onClose();
    };

    const onAccountSelect = (account: Account) => {
        const isUtxoBasedNetwork = isUtxoBased(account);

        if (isUtxoBasedNetwork) {
            setUtxoAccount(account);
        } else {
            const { address } = getUnusedAddressFromAccount(account);
            if (!address) return;
            handleOnAddressSelect(address);
        }
    };

    if (utxoAccount) {
        return (
            <UtxoReceiveAddressModal
                account={utxoAccount}
                onAddressSelect={handleOnAddressSelect}
                onCancel={onClose}
                onBackClick={() => setUtxoAccount(null)}
            />
        );
    }

    return (
        <ReceiveAccountModal
            symbol={symbol}
            onAccountSelect={onAccountSelect}
            onClose={onClose}
            selectedWallet={wallet}
            onSelectWallet={setWallet}
        />
    );
};
