import { RuleTester } from 'eslint';
import { parser } from 'typescript-eslint';

import { analyticsEventStatusRule } from './rule';

const DEPRECATED_JSDOC =
    '/** @deprecated The app no longer reports this event. Kept to document historical data. */';

const typescriptRuleTester = new RuleTester({
    languageOptions: {
        parser,
        parserOptions: { ecmaVersion: 2020, sourceType: 'module' },
    },
});

const deprecatedEvent =
    "export const fooEvent: EventDef<Attributes, EventType.Foo> = { name: EventType.Foo, status: 'deprecated' };";

typescriptRuleTester.run('analytics-event-status', analyticsEventStatusRule, {
    valid: [
        { code: `${DEPRECATED_JSDOC}\n${deprecatedEvent}` },
        { code: `/** @deprecated Replaced by barEvent. */\n${deprecatedEvent}` },
        {
            code: "export const fooEvent: EventDef<Attributes, EventType.Foo> = { name: EventType.Foo, status: 'active' };",
        },
        {
            code: 'export const fooEvent: EventDef<Attributes, EventType.Foo> = { name: EventType.Foo };',
        },
    ],
    invalid: [
        {
            code: deprecatedEvent,
            errors: [{ messageId: 'missingDeprecatedJsDoc' }],
            output: `${DEPRECATED_JSDOC}\n${deprecatedEvent}`,
        },
        {
            // The rule accepts only a JSDoc block (`/**`), not a plain block comment.
            code: `/* @deprecated */\n${deprecatedEvent}`,
            errors: [{ messageId: 'missingDeprecatedJsDoc' }],
            output: `/* @deprecated */\n${DEPRECATED_JSDOC}\n${deprecatedEvent}`,
        },
    ],
} as Parameters<typeof typescriptRuleTester.run>[2]);
