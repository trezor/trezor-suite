import { createBundleMethod, showOnTrezor } from '../commonFields';

const name = 'ethereumGetPublicKey';
const batch = [
    {
        name: 'path',
        type: 'input',
        value: `m/44'/60'/0'/0`,
    },
    showOnTrezor,
];

export default [
    {
        name,
        submitButton: 'Get public key',

        fields: batch,
    },

    createBundleMethod({ name, submitButton: 'Get multiple public keys', batch }),
];
