import { chunkify, showOnTrezor } from '../commonFields';

const name = 'solanaGetAddress';

const getAddress = {
    name: 'path',
    type: 'input',
    value: `m/44'/501'/0'/0'`,
};
const batch = [getAddress, showOnTrezor, chunkify];

export default [
    {
        name,
        submitButton: 'Get address',
        fields: batch,
    },
];
