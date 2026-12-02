import { Translation, type TranslationKey } from '@suite/intl';
import { SignVerifyFormat } from '@suite/sign-verify';
import {
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignatureFormat,
} from '@trezor/network-cardano-suite-common';

const FORMAT_LABELS: Record<CardanoSignatureFormat, TranslationKey> = {
    raw: 'TR_PUBLIC_KEY_RAW',
    cose: 'TR_PUBLIC_KEY_COSE',
};

const FORMAT_OPTIONS = CARDANO_SIGNATURE_FORMATS.map(value => ({
    value,
    label: <Translation id={FORMAT_LABELS[value]} />,
}));

type CardanoSignVerifyFormatProps = {
    value: CardanoSignatureFormat;
    onChange: (format: CardanoSignatureFormat) => void;
    isCompleted: boolean;
};

export const CardanoSignVerifyFormat = ({
    value,
    onChange,
    isCompleted,
}: CardanoSignVerifyFormatProps) => (
    <SignVerifyFormat
        value={value}
        onChange={onChange}
        options={FORMAT_OPTIONS}
        isCompleted={isCompleted}
    />
);
