import { Translation, type TranslationKey } from '@suite/intl';
import { SignVerifyFormat } from '@suite/sign-verify';
import { type BitcoinSignatureFormat } from '@trezor/network-bitcoin-suite-common';

const FORMAT_LABELS: Record<BitcoinSignatureFormat, TranslationKey> = {
    trezor: 'TR_BIP_SIG_FORMAT',
    electrum: 'TR_COMPATIBILITY_SIG_FORMAT',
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
}: BitcoinSignVerifyFormatProps) => (
    <SignVerifyFormat
        value={value}
        onChange={onChange}
        options={formats.map(format => ({
            value: format,
            label: <Translation id={FORMAT_LABELS[format]} />,
        }))}
        tooltip={
            <Translation
                id="TR_FORMAT_TOOLTIP"
                values={{
                    FormatDescription: chunks => <p>{chunks}</p>,
                    span: chunks => <strong>{chunks}</strong>,
                }}
            />
        }
        isCompleted={isCompleted}
    />
);
