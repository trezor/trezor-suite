import { allowDevDependenciesIn, allowTypeOnlyDevDependenciesIn, eslint } from '@trezor/eslint';

export default [
    ...eslint,
    {
        rules: {
            'no-underscore-dangle': 'off', // underscore is used
            camelcase: 'off', // camelcase is used
            'import/no-default-export': 'off', // Todo: shall be fixed
        },
    },
    allowDevDependenciesIn(['**/webpack/**']),
    // See the note in @trezor/connect-common: Connect's published closure stays small.
    allowTypeOnlyDevDependenciesIn(['**/src/**']),
];
