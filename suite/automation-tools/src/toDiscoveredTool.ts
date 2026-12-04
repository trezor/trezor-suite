import { typeErrorToIssues } from '@evolu/common';

import { toJsonSchema } from './toJsonSchema';
import { type DiscoveredTool, type Tool, type ToolInputSchema } from './types';

/**
 * Infers a tool's argument type from its schema.
 */
export const defineTool = <TInputSchema extends ToolInputSchema>(
    tool: Tool<TInputSchema>,
): Tool<TInputSchema> => tool;

/**
 * Parses call arguments (none means `{}`). Throws on a bad call, so the mistake is not hidden.
 */
export const parseToolArgs = <TInputSchema extends ToolInputSchema>(
    tool: Tool<TInputSchema>,
    args: unknown,
): TInputSchema['Output'] => {
    const schema: ToolInputSchema = tool.inputSchema;
    const result = schema.fromUnknown(args ?? {}, { errors: 'all' });
    if (!result.ok) {
        // Every issue with its path, so the MCP client can fix the whole call at once.
        const issues = typeErrorToIssues(schema, result.error).map(
            ({ path, message }) =>
                `✖ ${message}${path.length > 0 ? `\n  → at ${path.map(String).join('.')}` : ''}`,
        );
        throw new Error(`${tool.name}: ${issues.join('\n')}`);
    }

    // Widening to ToolInputSchema erased the Output type that this very schema produced.
    return result.value as TInputSchema['Output'];
};

export const toDiscoveredTool = <TInputSchema extends ToolInputSchema>(
    tool: Tool<TInputSchema>,
): DiscoveredTool => ({
    name: tool.name,
    description: tool.description,
    inputSchema: toJsonSchema(tool.inputSchema, tool.inputDescriptions),
    execute: args => tool.execute(parseToolArgs(tool, args)),
});
