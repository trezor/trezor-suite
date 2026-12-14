import { type AST, type Rule } from 'eslint';

type DisableDirective = {
    type: 'disable' | 'enable' | 'disable-line' | 'disable-next-line';
    node: { loc: AST.SourceLocation };
    value: string;
};

type SourceCodeWithDisableDirectives = {
    getDisableDirectives: () => { directives: DisableDirective[] };
};

type RuleOptions = {
    rules: string[];
};

const parseDirectiveRules = (value: string): string[] =>
    value
        .split(',')
        .map(rule => rule.trim())
        .filter(rule => rule.length > 0);

export const noRestrictedDisableRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Forbids eslint-disable directives targeting specific restricted rules.',
            recommended: false,
        },
        messages: {
            restrictedDisable:
                "Disabling '{{rule}}' is not allowed. Fix the underlying issue instead.",
        },
        schema: [
            {
                type: 'object',
                properties: {
                    rules: {
                        type: 'array',
                        items: { type: 'string' },
                        uniqueItems: true,
                    },
                },
                required: ['rules'],
                additionalProperties: false,
            },
        ],
    },
    create(context) {
        const options = context.options[0] as RuleOptions | undefined;
        const restrictedRules = new Set(options?.rules ?? []);

        if (restrictedRules.size === 0) {
            return {};
        }

        return {
            Program() {
                const { directives } = (
                    context.sourceCode as unknown as SourceCodeWithDisableDirectives
                ).getDisableDirectives();

                for (const { type, node, value } of directives) {
                    if (type === 'enable' || value === '') {
                        continue;
                    }

                    for (const rule of parseDirectiveRules(value)) {
                        if (!restrictedRules.has(rule)) {
                            continue;
                        }

                        context.report({
                            // Column -1 puts the report before the comment, so that the directive
                            // does not suppress it.
                            loc: {
                                start: { line: node.loc.start.line, column: -1 },
                                end: node.loc.end,
                            },
                            messageId: 'restrictedDisable',
                            data: { rule },
                        });
                    }
                }
            },
        };
    },
};
