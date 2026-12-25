import { type Page, errors, test } from '@playwright/test';

import { type DiscoveredTool, TOOL_DISCOVERY_EVENT, type ToolGroup } from '@suite/automation-tools';

// The tools answer once their chunk has loaded, shortly after the app boots.
const TOOLS_ANSWER_TIMEOUT_MS = 30_000;
// An interval, not animation frames, which a hidden window never paints.
const TOOLS_POLLING_MS = 100;

type FindToolParams = { eventName: string; name: string };

// Runs in the page, so it uses nothing from this module's scope.
const findTool = ({ eventName, name }: FindToolParams) => {
    let found: DiscoveredTool | undefined;
    const event = Object.assign(new Event(eventName), {
        respondWith: ({ tools }: ToolGroup) => {
            found ??= tools.find(tool => tool.name === name);
        },
    });
    window.dispatchEvent(event);

    return found;
};

/**
 * Runs Suite's automation tools (`suite.*`) the way chrome-devtools-mcp does, with no debugger attached.
 */
export class SuiteToolsFixture {
    constructor(private readonly page: Page) {}

    /** Resolves to the tool's result as `page.evaluate` returns it, see docs/tests/automation-tools.md. */
    execute(name: string, params: Record<string, unknown> = {}): Promise<unknown> {
        // The step names the tool only: a `suite.seed` payload is too large for a step title.
        return test.step(`SuiteTools.execute(${name})`, async () => {
            const tool = await this.page
                .waitForFunction(
                    findTool,
                    { eventName: TOOL_DISCOVERY_EVENT, name },
                    { polling: TOOLS_POLLING_MS, timeout: TOOLS_ANSWER_TIMEOUT_MS },
                )
                .catch((error: unknown) => {
                    if (error instanceof errors.TimeoutError) {
                        throw new Error(
                            `Suite lists no automation tool ${name}: check the tool name, the console for "Suite automation tools failed to load", and that the build is not codesigned.`,
                            { cause: error },
                        );
                    }
                    throw error;
                });

            try {
                return await tool.evaluate(
                    (discovered, toolParams) => discovered?.execute(toolParams),
                    params,
                );
            } finally {
                await tool.dispose();
            }
        });
    }
}
