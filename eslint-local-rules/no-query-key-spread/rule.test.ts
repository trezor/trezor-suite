import { RuleTester } from 'eslint';
import { parser } from 'typescript-eslint';

import { noQueryKeySpreadRule } from './rule';

const typescriptRuleTester = new RuleTester({
    languageOptions: {
        parser,
        parserOptions: { ecmaVersion: 2020, sourceType: 'module' },
    },
});

typescriptRuleTester.run('no-query-key-spread', noQueryKeySpreadRule, {
    valid: [
        {
            code: 'useQuery({ queryKey: keys.detail(id).queryKey, queryFn: () => fetchDetail(id) });',
        },
        {
            code: 'useQuery({ ...options, queryKey: keys.detail(id).queryKey, queryFn: () => f(id) });',
        },
        // Complete options bring their own query function, which is checked where it is defined.
        { code: 'useQuery({ ...keys.detail(id), enabled: isReady });' },
        { code: 'useQuery({ ...keys.detail(id), queryFn: fetchDetail });' },
        { code: 'useQuery({ ...keys.detail(id), queryFn: skipToken });' },
    ],
    invalid: [
        {
            code: 'useQuery({ ...keys.detail(id), queryFn: () => fetchDetail(id) });',
            errors: [{ messageId: 'spreadQueryKey' }],
        },
        {
            code: 'useQuery({ ...keys.detail(id), queryFn({ signal }) { return f(id, signal); } });',
            errors: [{ messageId: 'spreadQueryKey' }],
        },
        {
            code: 'useQuery({ ...keys.detail(id), queryFn: ready ? () => f(id) : skipToken });',
            errors: [{ messageId: 'spreadQueryKey' }],
        },
        {
            code: 'useQuery({ ...keys.detail(id), queryFn: (() => f(id)) as QueryFunction });',
            errors: [{ messageId: 'spreadQueryKey' }],
        },
    ],
});
