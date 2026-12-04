import { type AnyType, type ObjectProps } from '@evolu/common';

/**
 * A tool's input: one Evolu object Type, sent to the MCP as JSON Schema.
 */
export type ToolInputSchema = AnyType & { readonly name: 'Object'; readonly props: ObjectProps };

/**
 * One tool; `execute` gets arguments already parsed by its Type.
 */
export type Tool<TInputSchema extends ToolInputSchema = ToolInputSchema> = {
    name: string;
    description: string;
    inputSchema: TInputSchema;
    inputDescriptions?: Partial<Record<keyof TInputSchema['props'], string>>;
    execute: (args: TInputSchema['Output']) => unknown;
};

/**
 * A tool's input, or one of its values, as draft-07 JSON Schema.
 */
export type ToolInputJsonSchema = {
    $schema?: string;
    type?: string;
    description?: string;
    const?: unknown;
    enum?: unknown[];
    anyOf?: ToolInputJsonSchema[];
    minimum?: number;
    exclusiveMinimum?: number;
    maximum?: number;
    properties?: Record<string, ToolInputJsonSchema>;
    required?: string[];
    propertyNames?: ToolInputJsonSchema;
    additionalProperties?: boolean | ToolInputJsonSchema;
};

/**
 * One tool as chrome-devtools-mcp reads it.
 * The MCP serializes results:
 * DOM elements become clickable uids, functions and class instances print by type.
 */
export type DiscoveredTool = {
    name: string;
    description: string;
    inputSchema: ToolInputJsonSchema;
    execute: (args?: unknown) => unknown;
};

export type ToolGroup = {
    name: string;
    description: string;
    tools: DiscoveredTool[];
};
