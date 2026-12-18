import type { Rule } from 'eslint';
import type { ExportNamedDeclaration, Property } from 'estree';

const DEPRECATED_JSDOC =
    '/** @deprecated The app no longer reports this event. Kept to document historical data. */';

const isDeprecatedStatusProperty = (property: Property) =>
    property.key.type === 'Identifier' &&
    property.key.name === 'status' &&
    property.value.type === 'Literal' &&
    property.value.value === 'deprecated';

export const analyticsEventStatusRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        fixable: 'code',
        docs: {
            description:
                "Requires a `@deprecated` JSDoc on analytics events with `status: 'deprecated'`, so editors strike out their usages.",
            category: 'Best Practices',
            recommended: false,
        },
        messages: {
            missingDeprecatedJsDoc:
                "An event with `status: 'deprecated'` needs a `/** @deprecated ... */` JSDoc on its export, so editors strike out its usages.",
        },
        schema: [],
    },
    create(context) {
        const { sourceCode } = context;

        return {
            ExportNamedDeclaration(node: ExportNamedDeclaration & Rule.NodeParentExtension) {
                if (node.declaration?.type !== 'VariableDeclaration') return;

                const hasDeprecatedJsDoc = sourceCode
                    .getCommentsBefore(node)
                    .some(
                        comment =>
                            comment.type === 'Block' &&
                            comment.value.startsWith('*') &&
                            comment.value.includes('@deprecated'),
                    );
                if (hasDeprecatedJsDoc) return;

                for (const { init } of node.declaration.declarations) {
                    if (init?.type !== 'ObjectExpression') continue;

                    const statusProperty = init.properties.find(
                        (property): property is Property =>
                            property.type === 'Property' && isDeprecatedStatusProperty(property),
                    );
                    if (!statusProperty) continue;

                    context.report({
                        node: statusProperty,
                        messageId: 'missingDeprecatedJsDoc',
                        fix: fixer => fixer.insertTextBefore(node, `${DEPRECATED_JSDOC}\n`),
                    });
                }
            },
        };
    },
};
