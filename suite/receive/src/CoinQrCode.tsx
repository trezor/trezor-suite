import { type NetworkSymbol } from '@trezor/network-module-types';
import { QrCode, TokenIcon } from '@trezor/product-components';

// Kept small so the badge stays well within QR level H's ~30% error-correction budget and never
// damages the encoded data.
const COIN_LOGO_SIZE = 32;

type CoinQrCodeProps = {
    value: string;
    symbol?: NetworkSymbol;
};

export const CoinQrCode = ({ value, symbol }: CoinQrCodeProps) => (
    <QrCode
        value={value}
        centerIcon={symbol && <TokenIcon networkSymbol={symbol} size={COIN_LOGO_SIZE} />}
        data-testid="@wallet/receive/qr-code"
    />
);
