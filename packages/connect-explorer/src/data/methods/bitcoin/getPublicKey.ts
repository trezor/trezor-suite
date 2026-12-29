import { createBundleMethod, showOnTrezor } from '../commonFields';
import { select } from './common';

const name = 'getPublicKey';
const batch = [
    {
        name: 'path',
        type: 'input',
        value: `m/49'/0'/0'`,
    },
    showOnTrezor,
    {
        name: 'coin',
        optional: true,
        type: 'select',
        value: '',
        affect: 'path',
        data: [...select],
    },
];

export default [
    {
        name,
        submitButton: 'Get public key',

        fields: batch,
    },

    createBundleMethod({ name, submitButton: 'Get multiple public keys', batch }),
];
