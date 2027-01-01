import { Translation } from '@suite/intl';
import { BottomText, Icon, Link } from '@trezor/components';
import { CheckIcon } from '@trezor/icons';
import { HELP_CENTER_EVM_ADDRESS_CHECKSUM } from '@trezor/urls';

import { useRecipient } from './useRecipient';

type ChecksumHintProps = {
    outputId: number;
    /** The send form converts the address, so it owns this state. */
    checksummedAddress: string | null;
};

export const ChecksumHint = ({ outputId, checksummedAddress }: ChecksumHintProps) => {
    const { address, hasError } = useRecipient(outputId);

    // Shown until the address changes, so the user has time to read it.
    if (hasError || checksummedAddress !== address) {
        return null;
    }

    return (
        <BottomText
            iconComponent={<Icon as={CheckIcon} size={16} isDisabled={true} />}
            data-testid="@send/address/checksum"
        >
            <Translation
                id="TR_CHECKSUM_CONVERSION_INFO"
                values={{
                    a: chunks => <Link href={HELP_CENTER_EVM_ADDRESS_CHECKSUM}>{chunks}</Link>,
                }}
            />
        </BottomText>
    );
};
