import { chunkify, createBundleMethod, showOnTrezor } from '../commonFields';

const name = 'stellarGetAddress';
const batch = [
    {
        name: 'path',
        type: 'input',
        value: `m/44'/148'/0'`,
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
