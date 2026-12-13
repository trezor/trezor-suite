import { type AST, type Rule } from 'eslint';

type DisableDirective = {
    type: 'disable' | 'enable' | 'disable-line' | 'disable-next-line';
    node: { loc: AST.SourceLocation };
    value: string;
};

type InlineConfigNode = { loc: AST.SourceLocation; value: string };

type SourceCodeWithInlineConfig = {
    getDisableDirectives: () => { directives: DisableDirective[] };
    getInlineConfigNodes: () => InlineConfigNode[];
};

type RuleOptions = {
    rules: string[];
};

const parseDirectiveRules = (value: string): string[] =>
    value
        .split(',')
        // ESLint accepts quoted rule names.
        .map(rule => rule.trim().replace(/^(['"])(.*)\1$/, '$2'))
        .filter(rule => rule.length > 0);

// Rules configured by an inline `eslint` comment, without its `--` justification. ESLint's own
// parser, `applyInlineConfig()`, must not be called inside a rule.
const parseInlineConfigRules = (comment: string): string[] => {
    const [config = ''] = comment.split(/\s-{2,}\s/);

    return /^\s*eslint\s/.test(config)
        ? [...config.matchAll(/([@\w/-]+)['"]?\s*:/g)].map(([, rule = '']) => rule)
        : [];
};

export const noRestrictedDisableRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Forbids eslint-disable directives targeting specific restricted rules.',
            recommended: false,
        },
        messages: {
            restrictedDisable:
                "Disabling or reconfiguring '{{rule}}' in a file is not allowed. Fix the underlying issue instead.",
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
                const sourceCode = context.sourceCode as unknown as SourceCodeWithInlineConfig;

                const reportRestricted = (rules: string[], loc: AST.SourceLocation) => {
                    for (const rule of rules) {
                        if (!restrictedRules.has(rule)) {
                            continue;
                        }

                        context.report({
                            // Column -1 puts the report before the comment, so that the directive
                            // does not suppress it.
                            loc: { start: { line: loc.start.line, column: -1 }, end: loc.end },
                            messageId: 'restrictedDisable',
                            data: { rule },
                        });
                    }
                };

                for (const { type, node, value } of sourceCode.getDisableDirectives().directives) {
                    if (type === 'enable' || value === '') {
                        continue;
                    }

                    reportRestricted(parseDirectiveRules(value), node.loc);
                }

                for (const { value, loc } of sourceCode.getInlineConfigNodes()) {
                    reportRestricted(parseInlineConfigRules(value), loc);
                }
            },
        };
    },
};
