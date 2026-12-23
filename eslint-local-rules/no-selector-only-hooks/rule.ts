import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

type FunctionNode =
    ESTree.FunctionDeclaration | ESTree.FunctionExpression | ESTree.ArrowFunctionExpression;

type HookFrame = {
    function: FunctionNode;
    name: string;
    calledHooks: Set<string>;
};

type Options = {
    selectorHooks?: string[];
    pureHooks?: string[];
};

const HOOK_NAME = /^use[A-Z0-9]/;

const getFunctionName = (node: FunctionNode) => {
    if (node.type === 'FunctionDeclaration') {
        return node.id?.name;
    }

    const { parent } = node as FunctionNode & { parent?: ESTree.Node };

    if (parent?.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
        return parent.id.name;
    }

    return undefined;
};

const getCalleeName = (callee: ESTree.Expression | ESTree.Super) => {
    if (callee.type === 'Identifier') {
        return callee.name;
    }

    if (callee.type === 'MemberExpression' && callee.property.type === 'Identifier') {
        return callee.property.name;
    }

    return undefined;
};

/**
 * Reports custom hooks that only read the store. React state, effects, refs, context or queries
 * need a hook; reading Redux state and computing from it does not, and belongs in selectors that
 * also work outside React and memoize per value.
 */
export const noSelectorOnlyHooksRule: Rule.RuleModule = {
    meta: {
        type: 'suggestion',
        docs: {
            description: 'Disallows custom hooks that only call selector hooks.',
            category: 'Best Practices',
            recommended: false,
        },
        messages: {
            selectorOnlyHook:
                "'{{name}}' only reads the store. Write it as selectors, one per returned value.",
        },
        schema: [
            {
                type: 'object',
                properties: {
                    selectorHooks: { type: 'array', items: { type: 'string' } },
                    pureHooks: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
    },
    create(context) {
        const { selectorHooks = ['useSelector'], pureHooks = [] }: Options =
            context.options[0] ?? {};
        const frames: HookFrame[] = [];

        const enterFunction = (node: FunctionNode) => {
            const name = getFunctionName(node);

            if (name !== undefined && HOOK_NAME.test(name)) {
                frames.push({ function: node, name, calledHooks: new Set() });
            }
        };

        const exitFunction = (node: FunctionNode) => {
            const frame = frames.at(-1);

            if (frame?.function !== node) {
                return;
            }

            frames.pop();

            const hooks = [...frame.calledHooks];
            const readsStore = hooks.some(hook => selectorHooks.includes(hook));
            const onlyReadsStore = hooks.every(
                hook => selectorHooks.includes(hook) || pureHooks.includes(hook),
            );

            if (readsStore && onlyReadsStore) {
                context.report({
                    node: node.type === 'FunctionDeclaration' && node.id ? node.id : node,
                    messageId: 'selectorOnlyHook',
                    data: { name: frame.name },
                });
            }
        };

        return {
            FunctionDeclaration: enterFunction,
            FunctionExpression: enterFunction,
            ArrowFunctionExpression: enterFunction,
            'FunctionDeclaration:exit': exitFunction,
            'FunctionExpression:exit': exitFunction,
            'ArrowFunctionExpression:exit': exitFunction,
            CallExpression(node) {
                const frame = frames.at(-1);
                const calleeName = getCalleeName(node.callee);

                if (frame !== undefined && calleeName !== undefined && HOOK_NAME.test(calleeName)) {
                    frame.calledHooks.add(calleeName);
                }
            },
        };
    },
};
