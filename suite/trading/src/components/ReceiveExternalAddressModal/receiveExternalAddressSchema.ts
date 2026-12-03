import { type CoinExtraField } from 'invity-api';

import { yup } from '@suite/forms';
import { isHexValid, isInteger } from '@suite-common/wallet-utils';

export type ReceiveExternalAddressFormValues = {
    address: string;
    extraField: string;
};

const isExtraFieldValid = (value: string, type: CoinExtraField['type'] | undefined) => {
    if (type === 'hex') {
        return isHexValid(value);
    }

    if (type === 'number') {
        return isInteger(value);
    }

    return true;
};

type GetReceiveExternalAddressSchemaParams = {
    isAddressValid: (address: string) => boolean;
    extraFieldDescription: CoinExtraField | undefined;
    messages: {
        addressRequired: string;
        addressInvalid: string;
        extraFieldRequired: string;
        extraFieldInvalid: string;
    };
};

export const getReceiveExternalAddressSchema = ({
    isAddressValid,
    extraFieldDescription,
    messages,
}: GetReceiveExternalAddressSchemaParams) => {
    const extraFieldSchema = yup
        .string()
        .default('')
        .test(
            'extra-field-valid',
            messages.extraFieldInvalid,
            value => !value || isExtraFieldValid(value, extraFieldDescription?.type),
        );

    return yup.object({
        address: yup
            .string()
            .required(messages.addressRequired)
            .test(
                'address-valid',
                messages.addressInvalid,
                value => !value || isAddressValid(value),
            ),
        extraField: extraFieldDescription?.required
            ? extraFieldSchema.required(messages.extraFieldRequired)
            : extraFieldSchema,
    });
};
