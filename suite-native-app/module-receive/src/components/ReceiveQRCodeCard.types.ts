import type { TokenAddress } from '@suite-common/tokens';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type ReceiveQRCodeCardProps = {
    address: string;
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    qrCodeSize: number;
    onCopyAddress: () => Promise<void>;
};

export type ReceiveQRCodeContentProps = Omit<ReceiveQRCodeCardProps, 'onCopyAddress'>;
