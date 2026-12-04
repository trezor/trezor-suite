import type { Rule } from 'eslint';
import type { CallExpression, Expression, MemberExpression, Property, SpreadElement } from 'estree';

const SECRET_NAME = /PASSPHRASE/;
const ALLOWED_METHOD = 'addHiddenWallet';
const SUITE_ENTRY = 'suite';

// estree does not know TypeScript nodes such as TSNonNullExpression, so the parent walk is untyped.
type NodeWithParent = { type: string; parent?: NodeWithParent } & Record<string, any>;

const getPropertyName = (node: MemberExpression) => {
    if (!node.computed && node.property.type === 'Identifier') {
        return node.property.name;
    }
    if (node.property.type === 'Literal' && typeof node.property.value === 'string') {
        return node.property.value;
    }

    return undefined;
};

const isSecretEnvAccess = (node: MemberExpression) =>
    node.object.type === 'MemberExpression' &&
    node.object.object.type === 'Identifier' &&
    node.object.object.name === 'process' &&
    getPropertyName(node.object) === 'env' &&
    SECRET_NAME.test(getPropertyName(node) ?? '');

const skipNonNull = (node: NodeWithParent) => {
    let current = node;
    while (current.parent?.type === 'TSNonNullExpression') {
        current = current.parent;
    }

    return current;
};

// `if (!process.env.PASSPHRASE)` style presence checks never hand the value on.
const isGuard = (node: NodeWithParent) => {
    let current = node;
    let { parent } = current;
    while (parent) {
        if (parent.type === 'UnaryExpression' && parent.operator === '!') {
            return true;
        }
        if (
            (parent.type === 'IfStatement' || parent.type === 'ConditionalExpression') &&
            parent.test === current
        ) {
            return true;
        }
        if (parent.type !== 'LogicalExpression' && parent.type !== 'TSNonNullExpression') {
            return false;
        }
        current = parent;
        parent = current.parent;
    }

    return false;
};

const isAllowedMethodCall = (node: NodeWithParent): node is CallExpression & NodeWithParent =>
    node.type === 'CallExpression' &&
    node.callee.type === 'MemberExpression' &&
    node.callee.property.type === 'Identifier' &&
    node.callee.property.name === ALLOWED_METHOD;

const getKeyName = (key: Property['key']) => {
    if (key.type === 'Identifier') {
        return key.name;
    }
    if (key.type === 'Literal') {
        return String(key.value);
    }

    return undefined;
};

const findSuiteEntry = (options: Expression | SpreadElement | undefined) => {
    if (!options) {
        return { visible: true, suite: false };
    }
    if (options.type !== 'ObjectExpression') {
        return { visible: false, suite: false };
    }
    for (const property of options.properties) {
        if (property.type !== 'Property') {
            return { visible: false, suite: false };
        }
        if (getKeyName(property.key) === 'entry') {
            const suite = property.value.type === 'Literal' && property.value.value === SUITE_ENTRY;
            const visible = property.value.type === 'Literal';

            return { visible, suite };
        }
    }

    return { visible: true, suite: false };
};

/**
 * Keeps secret wallet passphrases out of Playwright traces: a `process.env.*PASSPHRASE*` value may
 * only be handed to `addHiddenWallet()`, which enters it on the device, and never typed in Suite.
 */
export const restrictSecretPassphraseUsageRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Allows process.env passphrases only as the first argument of addHiddenWallet() with on-device entry.',
            recommended: false,
        },
        messages: {
            notAllowed: `Secret passphrases end up in Playwright traces when Playwright handles them. Pass process.env.{{name}} straight to ${ALLOWED_METHOD}(), which enters it on the device, or only check its presence.`,
            suiteEntry: `${ALLOWED_METHOD}() with entry: '${SUITE_ENTRY}' types the passphrase in Suite, which records it in the Playwright trace. Use that entry only with throwaway passphrases.`,
            optionsNotVisible: `Write the ${ALLOWED_METHOD}() options as an object literal with a literal entry so the rule can see which entry a secret passphrase uses.`,
        },
        schema: [],
    },
    create(context) {
        return {
            MemberExpression(node) {
                const access = node as unknown as MemberExpression & NodeWithParent;
                if (!isSecretEnvAccess(access)) {
                    return;
                }

                const name = getPropertyName(access) ?? '';
                const value = skipNonNull(access);
                const { parent } = value;

                if (isGuard(value)) {
                    return;
                }

                if (parent && isAllowedMethodCall(parent) && parent.arguments[0] === value) {
                    const entry = findSuiteEntry(parent.arguments[1]);
                    if (!entry.visible) {
                        context.report({
                            node: parent.arguments[1] as Rule.Node,
                            messageId: 'optionsNotVisible',
                        });
                    } else if (entry.suite) {
                        context.report({ node, messageId: 'suiteEntry' });
                    }

                    return;
                }

                context.report({ node, messageId: 'notAllowed', data: { name } });
            },
        };
    },
};
