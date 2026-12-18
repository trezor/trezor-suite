import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { SignVerifyFormat } from '@suite-native/sign-verify';
import {
    CARDANO_SIGNATURE_FORMATS,
    type CardanoSignatureFormat,
} from '@trezor/network-cardano-suite-common';

const FORMAT_LABELS: Record<CardanoSignatureFormat, TxKeyPath> = {
    raw: 'signAndVerify.format.values.rawKey',
    cose: 'signAndVerify.format.values.cose',
};

type CardanoSignVerifyFormatProps = {
    value: CardanoSignatureFormat;
    onChange: (format: CardanoSignatureFormat) => void;
    isCompleted: boolean;
};

export const CardanoSignVerifyFormat = ({
    value,
    onChange,
    isCompleted,
}: CardanoSignVerifyFormatProps) => {
    const { translate } = useTranslate();

    return (
        <SignVerifyFormat
            value={value}
            onChange={onChange}
            options={CARDANO_SIGNATURE_FORMATS.map(format => ({
                value: format,
                label: translate(FORMAT_LABELS[format]),
            }))}
            isCompleted={isCompleted}
        />
    );
};
