import { Translation, type TranslationKey } from '@suite/intl';
import { BottomText, Icon } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';
import type {
    AddressCorrectionType,
    AppliedAddressCorrection,
} from '@trezor/network-module-suite-common-types';

import { useRecipient } from './useRecipient';

const autocorrectTranslationKeys: Record<AddressCorrectionType, TranslationKey> = {
    lowercase: 'TR_CONVERTED_TO_LOWERCASE',
    bchPrefix: 'TR_ADDED_BITCOINCASH_PREFIX',
    hexPrefix: 'TR_CONVERTED_HEX_PREFIX_TO_LOWERCASE',
};

type AddressCorrectionHintProps = {
    outputId: number;
    /** The send form's validator corrects the address, so it owns this state. */
    addressCorrection: AppliedAddressCorrection | null;
};

export const AddressCorrectionHint = ({
    outputId,
    addressCorrection,
}: AddressCorrectionHintProps) => {
    const { address, hasError } = useRecipient(outputId);

    // Shown until the address changes, so the user has time to read it.
    if (hasError || addressCorrection?.address !== address) {
        return null;
    }

    return (
        <BottomText
            iconComponent={<Icon as={InfoIcon} size={16} intent="info" />}
            data-testid="@send/address/correction"
        >
            <Translation id={autocorrectTranslationKeys[addressCorrection.type]} />
        </BottomText>
    );
};
