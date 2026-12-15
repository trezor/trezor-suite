import { WalletLabeling } from '@suite/account';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectPhysicalDeviceWallets,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import { Badge, Column, Modal, Row, Select } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { ReceiveAccountModalAccountsList } from './ReceiveAccountModalAccountsList';

interface ReceiveAccountModalProps {
    symbol: NetworkSymbol;
    onAccountSelect: (account: Account) => void;
    onClose: () => void;
    selectedWallet?: TrezorDevice;
    onSelectWallet: (wallet?: TrezorDevice) => void;
}

export const ReceiveAccountModal = ({
    symbol,
    onAccountSelect,
    onClose,
    selectedWallet,
    onSelectWallet,
}: ReceiveAccountModalProps) => {
    const wallets = useSelector(selectPhysicalDeviceWallets);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const activeWallet = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    return (
        <Modal heading="Receive account" onCancel={onClose} width={600}>
            <Column gap={12}>
                <Select
                    options={wallets}
                    value={selectedWallet}
                    onChange={onSelectWallet}
                    formatOptionLabel={wallet => (
                        <Row alignItems="center" gap={12}>
                            <WalletLabeling device={wallet} shouldUseDeviceLabel />
                            {wallet.state?.staticSessionId ===
                                activeWallet?.state?.staticSessionId && (
                                <Badge intent="explore">Current wallet</Badge>
                            )}
                        </Row>
                    )}
                />

                {selectedWallet && (
                    <ReceiveAccountModalAccountsList
                        wallet={selectedWallet}
                        symbol={symbol}
                        onAccountSelect={onAccountSelect}
                    />
                )}
            </Column>
        </Modal>
    );
};
