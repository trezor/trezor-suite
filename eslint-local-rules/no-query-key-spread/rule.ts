import type { Rule } from 'eslint';
import type { Expression, ObjectExpression, Property } from 'estree';

const isNamed = (property: ObjectExpression['properties'][number], name: string) =>
    property.type === 'Property' &&
    !property.computed &&
    property.key.type === 'Identifier' &&
    property.key.name === name;

// `fn as QueryFunction`, `fn satisfies QueryFunction` and `fn!` from the TypeScript parser.
const isTypeWrapper = (node: { type: string }): node is { type: string; expression: Expression } =>
    ['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression'].includes(node.type);

const isInlineFunction = (expression: Expression): boolean => {
    switch (expression.type) {
        case 'ArrowFunctionExpression':
        case 'FunctionExpression':
            return true;
        case 'ConditionalExpression':
            return (
                isInlineFunction(expression.consequent) || isInlineFunction(expression.alternate)
            );
        case 'LogicalExpression':
            return isInlineFunction(expression.left) || isInlineFunction(expression.right);
        default:
            return isTypeWrapper(expression) && isInlineFunction(expression.expression);
    }
};

export const noQueryKeySpreadRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Requires a literal `queryKey` next to an inline `queryFn`, so `@tanstack/query/exhaustive-deps` can compare them.',
            recommended: false,
        },
        messages: {
            spreadQueryKey:
                'Write `queryKey` as a property next to the inline `queryFn` (e.g. `queryKey: keys.x(…).queryKey`) instead of spreading it, so `@tanstack/query/exhaustive-deps` can check the function.',
        },
        schema: [],
    },
    create(context) {
        return {
            ObjectExpression(node: ObjectExpression) {
                const queryFn = node.properties.find((property): property is Property =>
                    isNamed(property, 'queryFn'),
                );
                if (!queryFn) return;

                const isInline =
                    queryFn.method ||
                    (queryFn.value.type !== 'ObjectPattern' &&
                        queryFn.value.type !== 'ArrayPattern' &&
                        queryFn.value.type !== 'RestElement' &&
                        queryFn.value.type !== 'AssignmentPattern' &&
                        isInlineFunction(queryFn.value));
                if (!isInline) return;
                if (node.properties.some(property => isNamed(property, 'queryKey'))) return;

                node.properties
                    .filter(property => property.type === 'SpreadElement')
                    .forEach(spread =>
                        context.report({ node: spread, messageId: 'spreadQueryKey' }),
                    );
            },
        };
    },
};
