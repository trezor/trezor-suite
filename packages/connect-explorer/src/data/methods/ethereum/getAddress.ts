import { chunkify, createBundleMethod, showOnTrezor } from '../commonFields';

const name = 'ethereumGetAddress';

const getAddress = {
    name: 'path',
    type: 'input',
    value: `m/44'/60'/0'/0/0`,
};
const batch = [getAddress, showOnTrezor, chunkify];

export default [
    {
        name,
        submitButton: 'Get address',
        fields: batch,
    },
    {
        name,
        submitButton: 'Get address GoChain',
        fields: [{ ...getAddress, value: `m/44'/6060'/0'/0/0` }, showOnTrezor, chunkify],
    },
    createBundleMethod({ name, submitButton: 'Get multiple addresses', batch }),
];
