import { RuleTester } from 'eslint';

import { noRestrictedDisableRule } from './rule';

const noopRule = { create: () => ({}) };

const ruleTester = new RuleTester({
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    plugins: {
        'react-hooks': { rules: { 'exhaustive-deps': noopRule } },
        '@tanstack/query': { rules: { 'exhaustive-deps': noopRule } },
    },
});

const options = [{ rules: ['react-hooks/exhaustive-deps'] }];

ruleTester.run('no-restricted-disable', noRestrictedDisableRule, {
    valid: [
        {
            code: '// eslint-disable-next-line no-console\nconsole.log(1);',
            options,
        },
        {
            code: '// eslint-disable-next-line @tanstack/query/exhaustive-deps\nconsole.log(1);',
            options,
        },
        {
            code: '/* eslint-disable no-console */\nconsole.log(1);\n/* eslint-enable no-console */',
            options,
        },
        {
            // String literals containing disable-comment text are not directives.
            code: "const text = '// eslint-disable-next-line react-hooks/exhaustive-deps';",
            options,
        },
        {
            code: '/* eslint no-console: "off", @tanstack/query/exhaustive-deps: "off" */\nconsole.log(1);',
            options,
        },
        {
            code: '/* eslint no-console: "off" -- not react-hooks/exhaustive-deps: that stays on */\nconsole.log(1);',
            options,
        },
    ],
    invalid: [
        {
            code: '// eslint-disable-next-line react-hooks/exhaustive-deps\nconsole.log(1);',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
        {
            code: '// eslint-disable-next-line react-hooks/exhaustive-deps -- reason\nconsole.log(1);',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
        {
            code: '// eslint-disable-next-line no-console, react-hooks/exhaustive-deps\nconsole.log(1);',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
        {
            code: 'console.log(1); // eslint-disable-line react-hooks/exhaustive-deps',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
        ...[
            '// eslint-disable-next-line "react-hooks/exhaustive-deps"',
            "// eslint-disable-next-line no-console, 'react-hooks/exhaustive-deps'",
            '/* eslint react-hooks/exhaustive-deps: "off" */',
            '/* eslint react-hooks/exhaustive-deps: 0 */',
            '/* eslint no-console: "off", "react-hooks/exhaustive-deps": ["off"] */',
        ].map(comment => ({
            code: `${comment}\nconsole.log(1);`,
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        })),
        {
            code: '/* eslint-disable react-hooks/exhaustive-deps */\nconsole.log(1);',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
        {
            code: '// eslint-disable-next-line react-hooks/exhaustive-deps -- reason, with comma\nconsole.log(1);',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
        {
            code: '/* eslint-disable\n  react-hooks/exhaustive-deps\n*/\nconsole.log(1);',
            options,
            errors: [
                {
                    messageId: 'restrictedDisable',
                    data: { rule: 'react-hooks/exhaustive-deps' },
                    line: 1,
                },
            ],
        },
    ],
});
