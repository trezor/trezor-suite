import { type CoinExtraField } from 'invity-api';

import { getReceiveExternalAddressSchema } from './receiveExternalAddressSchema';

const messages = {
    addressRequired: 'address required',
    addressInvalid: 'address invalid',
    extraFieldRequired: 'extra field required',
    extraFieldInvalid: 'extra field invalid',
};

const destinationTag: CoinExtraField = {
    name: 'Destination tag',
    description: 'Destination tag',
    required: false,
    type: 'number',
};

const getErrors = (
    values: { address: string; extraField: string },
    extraFieldDescription?: CoinExtraField,
) => {
    try {
        getReceiveExternalAddressSchema({
            isAddressValid: address => address === 'rValid',
            extraFieldDescription,
            messages,
        }).validateSync(values, { abortEarly: false });

        return [];
    } catch (error) {
        return (error as { errors: string[] }).errors;
    }
};

describe(getReceiveExternalAddressSchema.name, () => {
    it('accepts a valid address without an extra field', () => {
        expect(getErrors({ address: 'rValid', extraField: '' })).toEqual([]);
    });

    it('requires the address', () => {
        expect(getErrors({ address: '', extraField: '' })).toEqual([messages.addressRequired]);
    });

    it('rejects an address invalid for the network', () => {
        expect(getErrors({ address: 'rInvalid', extraField: '' })).toEqual([
            messages.addressInvalid,
        ]);
    });

    it('validates a number extra field', () => {
        expect(getErrors({ address: 'rValid', extraField: '123' }, destinationTag)).toEqual([]);
        expect(getErrors({ address: 'rValid', extraField: '12a' }, destinationTag)).toEqual([
            messages.extraFieldInvalid,
        ]);
    });

    it('validates a hex extra field', () => {
        const hexExtraField: CoinExtraField = { ...destinationTag, type: 'hex' };

        expect(getErrors({ address: 'rValid', extraField: 'abc1' }, hexExtraField)).toEqual([]);
        expect(getErrors({ address: 'rValid', extraField: 'xyz' }, hexExtraField)).toEqual([
            messages.extraFieldInvalid,
        ]);
    });

    it('requires the extra field only when its description says so', () => {
        expect(getErrors({ address: 'rValid', extraField: '' }, destinationTag)).toEqual([]);
        expect(
            getErrors({ address: 'rValid', extraField: '' }, { ...destinationTag, required: true }),
        ).toEqual([messages.extraFieldRequired]);
    });
});
