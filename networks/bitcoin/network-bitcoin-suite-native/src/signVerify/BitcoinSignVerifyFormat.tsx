import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { SignVerifyFormat } from '@suite-native/sign-verify';
import { type BitcoinSignatureFormat } from '@trezor/network-bitcoin-suite-common';

const FORMAT_LABELS: Record<BitcoinSignatureFormat, TxKeyPath> = {
    trezor: 'signAndVerify.format.values.trezor',
    electrum: 'signAndVerify.format.values.electrum',
};

type BitcoinSignVerifyFormatProps = {
    value: BitcoinSignatureFormat;
    onChange: (format: BitcoinSignatureFormat) => void;
    formats: readonly BitcoinSignatureFormat[];
    isCompleted: boolean;
};

export const BitcoinSignVerifyFormat = ({
    value,
    onChange,
    formats,
    isCompleted,
}: BitcoinSignVerifyFormatProps) => {
    const { translate } = useTranslate();

    return (
        <SignVerifyFormat
            value={value}
            onChange={onChange}
            options={formats.map(format => ({
                value: format,
                label: translate(FORMAT_LABELS[format]),
            }))}
            isCompleted={isCompleted}
        />
    );
};
