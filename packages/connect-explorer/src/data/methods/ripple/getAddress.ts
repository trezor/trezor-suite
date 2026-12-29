import { chunkify, createBundleMethod, showOnTrezor } from '../commonFields';

const name = 'rippleGetAddress';
const batch = [
    {
        name: 'path',
        type: 'input',
        value: `m/44'/144'/0'/0/0`,
    },
    showOnTrezor,
    chunkify,
];

export default [
    {
        name,
        submitButton: 'Get address',

        fields: batch,
    },

    createBundleMethod({ name, submitButton: 'Get multiple addresses', batch }),
];
