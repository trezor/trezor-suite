import type { Rule } from 'eslint';
import type { ExportNamedDeclaration, ObjectExpression } from 'estree';

const DEPRECATED_STATUS = 'deprecated';
const DEPRECATED_JSDOC =
    '/** @deprecated The app no longer reports this event. Kept to document historical data. */';
const EVENT_DEFINITION_KEYS = ['name', 'changelog'];
const TYPESCRIPT_WRAPPER_TYPES = ['TSSatisfiesExpression', 'TSAsExpression'];

type ObjectProperty = Extract<ObjectExpression['properties'][number], { type: 'Property' }>;

const isObjectExpression = (node: unknown): node is ObjectExpression =>
    typeof node === 'object' && node !== null && 'type' in node && node.type === 'ObjectExpression';

// `satisfies` and `as` wrap the object literal in TypeScript-only nodes that estree does not know.
const isTypeScriptWrapper = (node: unknown): node is { expression: unknown } =>
    typeof node === 'object' &&
    node !== null &&
    'type' in node &&
    typeof node.type === 'string' &&
    TYPESCRIPT_WRAPPER_TYPES.includes(node.type) &&
    'expression' in node;

const unwrapObjectExpression = (node: unknown): ObjectExpression | undefined => {
    if (isObjectExpression(node)) return node;
    if (isTypeScriptWrapper(node)) return unwrapObjectExpression(node.expression);

    return undefined;
};

const getPropertyName = (property: ObjectProperty) => {
    if (property.computed) return undefined;
    if (property.key.type === 'Identifier') return property.key.name;
    if (property.key.type === 'Literal' && typeof property.key.value === 'string') {
        return property.key.value;
    }

    return undefined;
};

const findProperty = (objectExpression: ObjectExpression, name: string) =>
    objectExpression.properties.find(
        (property): property is ObjectProperty =>
            property.type === 'Property' && getPropertyName(property) === name,
    );

const isEventDefinition = (objectExpression: ObjectExpression) =>
    EVENT_DEFINITION_KEYS.every(key => findProperty(objectExpression, key) !== undefined);

const isDeprecatedStatus = (property: ObjectProperty | undefined) =>
    property?.value.type === 'Literal' && property.value.value === DEPRECATED_STATUS;

const isDeprecatedJsDoc = (comment: { type: string; value: string }) =>
    comment.type === 'Block' &&
    comment.value.startsWith('*') &&
    /@deprecated\b/.test(comment.value);

export const analyticsEventStatusRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        fixable: 'code',
        docs: {
            description:
                "Keeps an analytics event's `status: 'deprecated'` and its `@deprecated` JSDoc in sync, so editors strike out usages of events the documentation lists as deprecated.",
            category: 'Best Practices',
            recommended: false,
        },
        messages: {
            missingDeprecatedJsDoc:
                "An event with `status: 'deprecated'` needs a `/** @deprecated ... */` JSDoc on its export, so editors strike out its usages.",
            missingDeprecatedStatus:
                "An event marked `@deprecated` needs `status: 'deprecated'`, so the analytics documentation lists it as deprecated.",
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
                    .some(isDeprecatedJsDoc);

                for (const declarator of node.declaration.declarations) {
                    const objectExpression = unwrapObjectExpression(declarator.init);
                    if (!objectExpression || !isEventDefinition(objectExpression)) continue;

                    const statusProperty = findProperty(objectExpression, 'status');
                    const isDeprecated = isDeprecatedStatus(statusProperty);

                    if (isDeprecated && !hasDeprecatedJsDoc && statusProperty) {
                        context.report({
                            node: statusProperty,
                            messageId: 'missingDeprecatedJsDoc',
                            fix: fixer => fixer.insertTextBefore(node, `${DEPRECATED_JSDOC}\n`),
                        });
                    }

                    if (!isDeprecated && hasDeprecatedJsDoc) {
                        context.report({ node: declarator, messageId: 'missingDeprecatedStatus' });
                    }
                }
            },
        };
    },
};
