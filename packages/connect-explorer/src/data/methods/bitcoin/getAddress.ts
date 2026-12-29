import { chunkify, createBundleMethod, showOnTrezor } from '../commonFields';
import { select } from './common';

const name = 'getAddress';
const batch = [
    {
        name: 'path',
        type: 'input',
        value: `m/49'/0'/0'/0/0`,
    },
    {
        name: 'coin',
        type: 'select',
        value: 'btc',
        affect: 'path',
        data: select.map(v => ({
            ...v,
            affectedValue: `${v.affectedValue}/0/0`,
        })),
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
