import { createBundleMethod, showOnTrezor } from '../commonFields';
import { cardanoDerivationType } from './common';

const name = 'cardanoGetPublicKey';
const batch = [
    {
        name: 'path',
        type: 'input',
        value: `m/44'/1815'/0'`,
    },
    showOnTrezor,
    cardanoDerivationType,
];

export default [
    {
        name,
        submitButton: 'Get public key',

        fields: batch,
    },

    createBundleMethod({ name, submitButton: 'Get multiple public keys', batch }),
];
