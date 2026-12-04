import { useWalletLabel } from '@suite/wallet';
import { type TrezorDevice } from '@suite-common/suite-types';
import { Text } from '@trezor/components';

type WalletLabelingProps = {
    device: TrezorDevice;
    shouldUseDeviceLabel?: boolean;
};

export const WalletLabeling = ({ device, shouldUseDeviceLabel }: WalletLabelingProps) => {
    const { label } = useWalletLabel({ device, shouldUseDeviceLabel });

    return <Text textWrap="nowrap">{label}</Text>;
};
