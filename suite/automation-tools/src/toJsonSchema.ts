import { type ToolInputJsonSchema, type ToolInputSchema } from './types';

// The runtime metadata Evolu Types expose; only what the tool inputs use.
type TypeTree = {
    name: string;
    parent: TypeTree | null;
    props?: Record<string, TypeTree | { type: TypeTree }>;
    record?: TypeTree;
    key?: TypeTree;
    value?: TypeTree;
    members?: TypeTree[];
    expected?: unknown;
};

const toSchema = (type: TypeTree): ToolInputJsonSchema => {
    // Brands and refinements without a JSON Schema counterpart keep their parent's schema.
    const parent = type.parent ? toSchema(type.parent) : {};

    switch (type.name) {
        case 'String':
            return { type: 'string' };
        case 'Number':
            return { type: 'number' };
        case 'Boolean':
            return { type: 'boolean' };
        case 'Int':
            return {
                ...parent,
                type: 'integer',
                minimum: Number.MIN_SAFE_INTEGER,
                maximum: Number.MAX_SAFE_INTEGER,
            };
        case 'NonNegative':
            return { ...parent, minimum: 0 };
        case 'Positive': {
            const { minimum: _minimum, ...rest } = parent;

            return { ...rest, exclusiveMinimum: 0 };
        }
        case 'Literal':
            return { ...parent, const: type.expected };
        case 'Union': {
            const members = (type.members ?? []).map(toSchema);

            return members.every(member => 'const' in member)
                ? { type: members[0]?.type, enum: members.map(member => member.const) }
                : { anyOf: members };
        }
        case 'Record':
            return {
                type: 'object',
                propertyNames: type.key && toSchema(type.key),
                additionalProperties: type.value && toSchema(type.value),
            };
        case 'Object': {
            const props = Object.entries(type.props ?? {});
            const required = props.filter(([, prop]) => 'name' in prop).map(([key]) => key);

            return {
                type: 'object',
                properties: Object.fromEntries(
                    props.map(([key, prop]) => [key, toSchema('name' in prop ? prop : prop.type)]),
                ),
                ...(required.length > 0 && { required }),
                additionalProperties: type.record?.value ? toSchema(type.record.value) : false,
            };
        }
        default:
            return parent;
    }
};

/**
 * Draft-07: the MCP's ajv knows no newer draft. Evolu Types carry no descriptions, so they come
 * separately, one per input property.
 */
export const toJsonSchema = (
    type: ToolInputSchema,
    descriptions: Partial<Record<string, string>> = {},
): ToolInputJsonSchema => {
    const schema = toSchema(type);

    return {
        $schema: 'http://json-schema.org/draft-07/schema#',
        ...schema,
        properties: Object.fromEntries(
            Object.entries(schema.properties ?? {}).map(([key, property]) => [
                key,
                descriptions[key] ? { ...property, description: descriptions[key] } : property,
            ]),
        ),
    };
};
