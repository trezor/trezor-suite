type Schema = {
    $ref?: string;
    type?: string | string[];
    enum?: unknown[];
    anyOf?: Schema[];
    oneOf?: Schema[];
    allOf?: Schema[];
    properties?: Record<string, Schema>;
    required?: string[];
    additionalProperties?: boolean | Schema;
    items?: Schema;
    format?: string;
    pattern?: string;
    minLength?: number;
    maxLength?: number;
    minItems?: number;
    maxItems?: number;
    minimum?: number;
    exclusiveMinimum?: number;
    maximum?: number;
    default?: unknown;
    description?: string;
    deprecated?: boolean;
};

type Parameter = {
    name: string;
    in: 'path' | 'query' | 'header';
    required?: boolean;
    description?: string;
    schema: Schema;
};

type JsonContent = { content?: { 'application/json'?: { schema: Schema } } };

type Operation = {
    operationId: string;
    summary?: string;
    parameters?: Parameter[];
    requestBody?: JsonContent;
    responses: Record<string, JsonContent>;
};

export type OpenApiSpec = {
    info: { title: string; version: string };
    components: { schemas: Record<string, Schema> };
    paths: Record<string, Record<string, Operation>>;
};

export type GenerateEvoluApiOptions = {
    /** Names the script that generates the module, in its header. */
    generatedBy: string;
};

const pascalCase = (value: string) =>
    value
        .split(/[^A-Za-z0-9]/)
        .filter(Boolean)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');

const propertyKey = (name: string) =>
    /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);

const jsDoc = ({ description, default: defaultValue, deprecated }: Schema) => {
    const lines = [
        description,
        defaultValue !== undefined && `Defaults to ${JSON.stringify(defaultValue)}.`,
        deprecated && '@deprecated',
    ].filter((line): line is string => typeof line === 'string');
    const text = lines.join('\n').replaceAll('*/', '*\\/');

    if (!text) return '';

    return text.includes('\n')
        ? `/**\n * ${text.replaceAll('\n', '\n * ')}\n */\n`
        : `/** ${text} */\n`;
};

const withChecks = (type: string, checks: Array<string | false>) =>
    checks.reduce<string>((parent, check) => (check ? `${check}(${parent})` : parent), type);

const objectMembers = (schema: Schema) => schema.allOf ?? [schema];

const alternativesOf = (schema: Schema) => schema.anyOf ?? schema.oneOf;

const isRecord = (members: Schema[]) =>
    members.length === 1 && !members[0]?.$ref && !Object.keys(members[0]?.properties ?? {}).length;

const recordValue = ([member]: Schema[]) =>
    typeof member?.additionalProperties === 'object' ? member.additionalProperties : {};

const nonNullTypeOf = (schema: Schema, path: string) => {
    const [type, ...otherTypes] = [schema.type ?? []].flat().filter(t => t !== 'null');
    if (otherTypes.length) throw new Error(`Unsupported multi-type schema of ${path}`);

    return type;
};

const isNullable = (schema: Schema) => [schema.type].flat().includes('null');

// The spec inlines components instead of referencing them, so a schema equal to a component
// (up to its annotations) is emitted as a reference to that component.
const shapeKey = ({ description: _, deprecated: __, ...schema }: Schema) => JSON.stringify(schema);

const componentPrefix = '#/components/schemas/';

export const generateEvoluApi = (spec: OpenApiSpec, { generatedBy }: GenerateEvoluApiOptions) => {
    const { schemas } = spec.components;
    const getComponent = (name: string) => {
        const schema = schemas[name];
        if (!schema) throw new Error(`Unknown component ${name}`);

        return schema;
    };
    const componentByShape = new Map<string, string>();
    Object.entries(schemas).forEach(([name, schema]) => {
        if (!componentByShape.has(shapeKey(schema))) componentByShape.set(shapeKey(schema), name);
    });
    const componentNameOf = (schema: Schema) =>
        schema.$ref?.replace(componentPrefix, '') ?? componentByShape.get(shapeKey(schema));

    const operations = Object.values(spec.paths).flatMap(methods => Object.values(methods));
    const bodyOf = (operation: Operation) =>
        operation.requestBody?.content?.['application/json']?.schema;

    const requestComponents = new Set<string>();
    const collectRequestComponents = (node: unknown): void => {
        if (typeof node !== 'object' || node === null) return;
        const name = componentNameOf(node as Schema);
        if (name !== undefined && !requestComponents.has(name)) {
            requestComponents.add(name);
            collectRequestComponents(getComponent(name));
        }
        Object.values(node).forEach(collectRequestComponents);
    };
    operations.forEach(operation => collectRequestComponents(bodyOf(operation)));

    // Only what Suite sends is held to `additionalProperties: false`. A response the server
    // extends with a new field must still parse.
    let isRequest = false;

    let componentRefs = new Set<string>();
    const referenceOf = (schema: Schema, component?: string) => {
        const reference = componentNameOf(schema);
        if (reference === undefined || reference === component) return undefined;
        componentRefs.add(reference);

        return reference;
    };

    const imports = new Set<string>();
    const use = (name: string) => {
        imports.add(name);

        return name;
    };

    const enumCounts = new Map<string, number>();
    const countEnums = (node: unknown): void => {
        if (typeof node !== 'object' || node === null) return;
        const schema = node as Schema;
        if (schema.enum && schema.enum.length > 1 && !componentByShape.has(shapeKey(schema))) {
            const key = JSON.stringify(schema.enum);
            enumCounts.set(key, (enumCounts.get(key) ?? 0) + 1);
        }
        Object.values(node).forEach(countEnums);
    };
    countEnums(spec);

    const enumDeclarations: string[] = [];
    const enumNames = new Map<string, string>();
    // An enum the spec repeats, such as the list of networks, is declared once.
    const sharedEnumOf = (values: unknown[], path: string) => {
        const key = JSON.stringify(values);
        if ((enumCounts.get(key) ?? 0) < 2) return undefined;
        if (!enumNames.has(key)) {
            const name = `${path}Enum`;
            enumNames.set(key, name);
            enumDeclarations.push(
                `const ${name} = ${use('union')}(${values.map(value => JSON.stringify(value)).join(', ')});\ntype ${name} = typeof ${name}.Output;`,
            );
        }

        return enumNames.get(key);
    };

    const evoluObject = (members: Schema[], path: string) => {
        let exact = false;
        const props = members.flatMap(member => {
            if (member.$ref) {
                const name = referenceOf(member) ?? '';
                exact ||= isRequest && getComponent(name).additionalProperties === false;

                return [`...${name}Type.props`];
            }
            exact ||= isRequest && member.additionalProperties === false;

            return Object.entries(member.properties ?? {}).map(([name, property]) => {
                const type = evoluTypeOf(property, `${path}${pascalCase(name)}`);

                return `${propertyKey(name)}: ${member.required?.includes(name) ? type : `${use('optional')}(${type})`}`;
            });
        });
        const rest = exact ? '' : `, ${use('record')}(${use('String')}, ${use('Unknown')})`;

        return `${use('object')}({\n${props.join(',\n')}\n}${rest})`;
    };

    const evoluNonNullTypeOf = (schema: Schema, path: string) => {
        if (schema.enum) {
            const values = schema.enum.map(value => JSON.stringify(value)).join(', ');

            return (
                sharedEnumOf(schema.enum, path) ??
                `${use(schema.enum.length === 1 ? 'literal' : 'union')}(${values})`
            );
        }
        const alternatives = alternativesOf(schema);
        if (alternatives) {
            return `${use('union')}(${alternatives.map(member => evoluTypeOf(member, path)).join(', ')})`;
        }

        const type = nonNullTypeOf(schema, path);
        switch (type) {
            case undefined:
                return use(isNullable(schema) ? 'Null' : 'Unknown');
            case 'string':
                return withChecks(
                    use(schema.format === 'date-time' ? 'DateIsoFromRfc3339' : 'String'),
                    [
                        schema.pattern !== undefined &&
                            `${use('regex')}(${JSON.stringify(path)}, /${schema.pattern.replaceAll('/', '\\/')}/)`,
                        schema.minLength !== undefined && `${use('minLength')}(${schema.minLength})`,
                        schema.maxLength !== undefined && `${use('maxLength')}(${schema.maxLength})`,
                    ],
                );
            case 'number':
            case 'integer':
                return withChecks(use(type === 'integer' ? 'Int' : 'Number'), [
                    schema.minimum !== undefined &&
                        `${use('greaterThanOrEqualTo')}(${schema.minimum})`,
                    schema.exclusiveMinimum !== undefined &&
                        `${use('greaterThan')}(${schema.exclusiveMinimum})`,
                    schema.maximum !== undefined && `${use('lessThanOrEqualTo')}(${schema.maximum})`,
                ]);
            case 'boolean':
                return use('Boolean');
            case 'array':
                return withChecks(
                    `${use('array')}(${evoluTypeOf(schema.items ?? {}, `${path}Item`)})`,
                    [
                        schema.minItems !== undefined && `${use('minLength')}(${schema.minItems})`,
                        schema.maxItems !== undefined && `${use('maxLength')}(${schema.maxItems})`,
                    ],
                );
            default:
                throw new Error(`Unsupported schema type ${type} of ${path}`);
        }
    };

    // The Evolu Type, referring to components by their unexported Types.
    const evoluTypeOf = (schema: Schema, path: string, component?: string): string => {
        const reference = referenceOf(schema, component);
        if (reference) return `${reference}Type`;

        const members = objectMembers(schema);
        if (schema.allOf || nonNullTypeOf(schema, path) === 'object') {
            const type = isRecord(members)
                ? `${use('record')}(${use('String')}, ${evoluTypeOf(recordValue(members), path)})`
                : evoluObject(members, path);

            return isNullable(schema) ? `${use('nullOr')}(${type})` : type;
        }
        const type = evoluNonNullTypeOf(schema, path);

        return isNullable(schema) && type !== 'Null' ? `${use('nullOr')}(${type})` : type;
    };

    // The TypeScript type of the values the Evolu Type outputs, without its brands.
    const tsTypeOf = (schema: Schema, path: string, component?: string): string => {
        const reference = referenceOf(schema, component);
        if (reference) return reference;

        const nullable = (type: string) => (isNullable(schema) ? `${type} | null` : type);
        const members = objectMembers(schema);
        if (schema.enum) {
            return nullable(
                sharedEnumOf(schema.enum, path) ??
                    schema.enum.map(value => JSON.stringify(value)).join(' | '),
            );
        }
        const alternatives = alternativesOf(schema);
        if (alternatives) {
            return `(${alternatives.map(member => tsTypeOf(member, path)).join(' | ')})`;
        }
        if (schema.allOf || nonNullTypeOf(schema, path) === 'object') {
            if (isRecord(members)) {
                return nullable(
                    `Readonly<Partial<Record<string, ${tsTypeOf(recordValue(members), path)}>>>`,
                );
            }

            return nullable(
                members
                    .map(member =>
                        member.$ref
                            ? tsTypeOf(member, path)
                            : `{\n${Object.entries(member.properties ?? {})
                                  .map(
                                      ([name, property]) =>
                                          `${jsDoc(property)}readonly ${propertyKey(name)}${member.required?.includes(name) ? '' : '?'}: ${tsTypeOf(property, `${path}${pascalCase(name)}`)};`,
                                  )
                                  .join('\n')}\n}`,
                    )
                    .join(' & '),
            );
        }

        const type = nonNullTypeOf(schema, path);
        switch (type) {
            case undefined:
                return isNullable(schema) ? 'null' : 'unknown';
            case 'string':
            case 'number':
            case 'boolean':
                return nullable(type);
            case 'integer':
                return nullable('number');
            case 'array':
                return nullable(`ReadonlyArray<${tsTypeOf(schema.items ?? {}, `${path}Item`)}>`);
            default:
                throw new Error(`Unsupported schema type ${type} of ${path}`);
        }
    };

    const exportType = (name: string, schema: Schema, evoluType: string, tsType: string) =>
        `${jsDoc(schema)}export type ${name} = ${tsType};\nexport const ${name}: ApiType<${name}> = ${evoluType};`;

    const declarations: string[] = [];
    const emitted = new Set<string>();
    const emitComponent = (name: string) => {
        if (emitted.has(name)) return;
        emitted.add(name);
        componentRefs = new Set();
        isRequest = requestComponents.has(name);
        const schema = getComponent(name);
        const evoluType = evoluTypeOf(schema, name, name);
        const tsType = tsTypeOf(schema, name, name);
        [...componentRefs].forEach(emitComponent);
        declarations.push(
            `const ${name}Type = ${evoluType};\n${exportType(name, schema, `${name}Type`, tsType)}`,
        );
    };
    Object.keys(schemas).forEach(emitComponent);

    const parameterGroups = [
        ['path', 'Params'],
        ['query', 'QueryParams'],
        ['header', 'Header'],
    ] as const;
    operations.forEach(operation => {
        const name = pascalCase(operation.operationId);
        const parameterSchemas = parameterGroups.flatMap(([location, suffix]) => {
            const parameters = (operation.parameters ?? []).filter(p => p.in === location);
            const properties = parameters.map(parameter => [
                parameter.name,
                {
                    ...parameter.schema,
                    description: parameter.description ?? parameter.schema.description,
                },
            ]);
            const schema: Schema = {
                type: 'object',
                properties: Object.fromEntries(properties),
                required: parameters.filter(p => p.required).map(p => p.name),
                additionalProperties: false,
            };

            return parameters.length ? [[`${name}${suffix}`, schema, true] as const] : [];
        });
        const body = bodyOf(operation);
        const response = operation.responses['200']?.content?.['application/json']?.schema;
        const schemasByName = [
            ...parameterSchemas,
            ...(body ? [[`${name}Body`, body, true] as const] : []),
            ...(response ? [[`${name}Response`, response, false] as const] : []),
        ];

        declarations.push(
            `${jsDoc({ description: operation.summary })}${schemasByName
                .map(([typeName, schema, isRequestSchema]) => {
                    isRequest = isRequestSchema;

                    return exportType(
                        typeName,
                        {},
                        evoluTypeOf(schema, typeName),
                        tsTypeOf(schema, typeName),
                    );
                })
                .join('\n')}`,
        );
    });

    const typeImports = ['type Result', 'type StandardSchemaV1', 'type TypeError'];

    return [
        jsDoc({
            description: [
                `Generated by ${generatedBy}.`,
                'Do not edit manually.',
                spec.info.title,
                `OpenAPI spec version: ${spec.info.version}`,
            ].join('\n'),
        }),
        `import { ${[...[...imports].sort(), ...typeImports].join(', ')} } from '@evolu/common';`,
        [
            '// The exported Types are typed by the values they parse only: the inferred type of an Evolu',
            '// object Type nests the errors of all its fields, which grows past what TypeScript can emit.',
            'interface ApiType<T> extends StandardSchemaV1<unknown, T> {',
            '    readonly fromUnknown: (value: unknown) => Result<T, TypeError>;',
            '}',
        ].join('\n'),
        ...enumDeclarations,
        ...declarations,
    ].join('\n\n');
};
