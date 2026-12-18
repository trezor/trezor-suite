import type { Rule } from 'eslint';
import type { CallExpression, Expression, MemberExpression, Property, SpreadElement } from 'estree';

const SECRET_NAME = /PASSPHRASE|MNEMONIC/;
const MNEMONIC_NAME = /MNEMONIC/;
const DEFAULT_ALLOWED_METHOD = 'addHiddenWallet';
const DEFAULT_TYPED_ENTRY = 'suite';

type Options = {
    allowedMethod?: string;
    typedEntry?: string;
};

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

// `if (!process.env.E2E_TEST_PASSPHRASE)` style presence checks never hand the value on.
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

const isMethodCall = (
    node: NodeWithParent,
    method: string,
): node is CallExpression & NodeWithParent =>
    node.type === 'CallExpression' &&
    node.callee.type === 'MemberExpression' &&
    node.callee.property.type === 'Identifier' &&
    node.callee.property.name === method;

const getKeyName = (key: Property['key']) => {
    if (key.type === 'Identifier') {
        return key.name;
    }
    if (key.type === 'Literal') {
        return String(key.value);
    }

    return undefined;
};

const findTypedEntry = (options: Expression | SpreadElement | undefined, typedEntry: string) => {
    if (!options) {
        return { visible: true, typed: false };
    }
    if (options.type !== 'ObjectExpression') {
        return { visible: false, typed: false };
    }
    for (const property of options.properties) {
        if (property.type !== 'Property') {
            return { visible: false, typed: false };
        }
        if (getKeyName(property.key) === 'entry') {
            const typed = property.value.type === 'Literal' && property.value.value === typedEntry;
            const visible = property.value.type === 'Literal';

            return { visible, typed };
        }
    }

    return { visible: true, typed: false };
};

// Assigning or deleting the variable never hands its value on.
const isWrite = (node: NodeWithParent) =>
    (node.parent?.type === 'AssignmentExpression' &&
        node.parent.operator === '=' &&
        node.parent.left === node) ||
    (node.parent?.type === 'UnaryExpression' && node.parent.operator === 'delete');

const isTrackedConstInitializer = (node: NodeWithParent) => {
    const declarator = node.parent;
    const declaration = declarator?.parent;

    return (
        declarator?.type === 'VariableDeclarator' &&
        declarator.init === node &&
        declarator.id.type === 'Identifier' &&
        declaration?.type === 'VariableDeclaration' &&
        declaration.kind === 'const' &&
        declaration.parent?.type !== 'ExportNamedDeclaration'
    );
};

/**
 * Keeps secret wallet passphrases out of test artifacts: a `process.env.*PASSPHRASE*` value may
 * only be handed to the page object method that enters it on the device, and never typed by the
 * test runner, which records it.
 */
export const restrictSecretPassphraseUsageRule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Allows process.env passphrases only as the first argument of the on-device entry method.',
            recommended: false,
        },
        messages: {
            notAllowed:
                'Secret passphrases end up in test artifacts when the test runner handles them. Pass process.env.{{name}} straight to {{allowedMethod}}(), which enters it on the device, or only check its presence.',
            typedEntry:
                "{{allowedMethod}}() with entry: '{{typedEntry}}' types the passphrase, which records it in the test artifacts. Use that entry only with throwaway passphrases.",
            optionsNotVisible:
                'Write the {{allowedMethod}}() options as an object literal with a literal entry so the rule can see which entry a secret passphrase uses.',
            mnemonicNotAllowed:
                "The device setup resolves secret mnemonics itself: select the wallet with deviceSetup: { mnemonic: 'mnemonic_secret' } instead of reading process.env.{{name}}, or only check its presence.",
        },
        schema: [
            {
                type: 'object',
                properties: {
                    allowedMethod: { type: 'string' },
                    typedEntry: { type: 'string' },
                },
                additionalProperties: false,
            },
        ],
    },
    create(context) {
        const options: Options = context.options[0] ?? {};
        const allowedMethod = options.allowedMethod ?? DEFAULT_ALLOWED_METHOD;
        const typedEntry = options.typedEntry ?? DEFAULT_TYPED_ENTRY;
        const data = { allowedMethod, typedEntry };

        const checkUsage = (node: NodeWithParent, name: string) => {
            const value = skipNonNull(node);
            const { parent } = value;

            if (isGuard(value)) {
                return;
            }

            if (parent && isMethodCall(parent, allowedMethod) && parent.arguments[0] === value) {
                const entry = findTypedEntry(parent.arguments[1], typedEntry);
                if (!entry.visible) {
                    context.report({
                        node: parent.arguments[1] as Rule.Node,
                        messageId: 'optionsNotVisible',
                        data,
                    });
                } else if (entry.typed) {
                    context.report({ node: node as Rule.Node, messageId: 'typedEntry', data });
                }

                return;
            }

            context.report({
                node: node as Rule.Node,
                messageId: 'notAllowed',
                data: { ...data, name },
            });
        };

        return {
            MemberExpression(node) {
                const access = node as unknown as MemberExpression & NodeWithParent;
                if (!isSecretEnvAccess(access)) {
                    return;
                }

                const name = getPropertyName(access) ?? '';
                const value = skipNonNull(access);

                if (isWrite(value)) {
                    return;
                }

                if (MNEMONIC_NAME.test(name)) {
                    if (!isGuard(value)) {
                        context.report({ node, messageId: 'mnemonicNotAllowed', data: { name } });
                    }

                    return;
                }

                if (isTrackedConstInitializer(value)) {
                    const [variable] = context.sourceCode.getDeclaredVariables(
                        value.parent as Rule.Node,
                    );
                    for (const reference of variable?.references ?? []) {
                        if (reference.init) {
                            continue;
                        }
                        checkUsage(reference.identifier as NodeWithParent, name);
                    }

                    return;
                }

                checkUsage(access, name);
            },
        };
    },
};
