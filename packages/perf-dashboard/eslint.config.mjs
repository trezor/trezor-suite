import { eslint } from '@trezor/eslint';

export default [
    ...eslint,
    {
        // Preact takes DOM attribute names (`spellcheck`), which this React rule rejects.
        rules: { 'react/no-unknown-property': 'off' },
    },
];
