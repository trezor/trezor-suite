import { createBundleMethod, showOnTrezor } from '../commonFields';

const name = 'solanaGetPublicKey';

const getAddress = {
    name: 'path',
    type: 'input',
    value: `m/44'/501'/0'/0'`,
};

const batch = [getAddress, showOnTrezor];

export default [
    {
        name,
        submitButton: 'Get public key',
        fields: batch,
    },
    createBundleMethod({ name, submitButton: 'Get multiple public keys', batch }),
];
