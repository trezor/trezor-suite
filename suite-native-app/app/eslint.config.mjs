import { allowDevDependenciesIn, eslint } from '@trezor/eslint';

export default [
    ...eslint,
    allowDevDependenciesIn(['**/metro.config.js', '**/InitRoseniteDevTools.tsx']),
    {
        files: ['e2e/**/*.ts'],
        ignores: ['e2e/trezorDetoxRunner/**'],
        rules: {
            'local-rules/restrict-secret-passphrase-usage': [
                'error',
                { allowedMethod: 'openPassphraseWallet', typedEntry: 'app' },
            ],
        },
    },
];
