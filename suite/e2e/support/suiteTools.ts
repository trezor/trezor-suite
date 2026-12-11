import { type Page, expect, test } from '@playwright/test';

// The event chrome-devtools-mcp dispatches and a gated Suite answers, see docs/tests/automation-tools.md.
const TOOL_DISCOVERY_EVENT = 'devtoolstooldiscovery';
// The tools answer once their chunk has loaded, shortly after the app boots.
const TOOLS_ANSWER_TIMEOUT_MS = 30_000;

type DiscoveredTool = {
    name: string;
    execute: (args: unknown) => unknown;
};

type ToolGroup = { tools: DiscoveredTool[] };

type ExecuteToolParams = {
    eventName: string;
    name: string;
    params: Record<string, unknown>;
};

// The two functions below run in the page, so they use nothing from this module's scope.
const listToolNames = (eventName: string) => {
    const names: string[] = [];
    const event = Object.assign(new Event(eventName), {
        respondWith: (group: ToolGroup) => names.push(...group.tools.map(tool => tool.name)),
    });
    window.dispatchEvent(event);

    return names;
};

const executeTool = ({ eventName, name, params }: ExecuteToolParams) => {
    const tools: DiscoveredTool[] = [];
    const event = Object.assign(new Event(eventName), {
        respondWith: (group: ToolGroup) => tools.push(...group.tools),
    });
    window.dispatchEvent(event);
    const tool = tools.find(candidate => candidate.name === name);
    if (!tool) {
        throw new Error(`Suite lists no automation tool ${name}.`);
    }

    return tool.execute(params);
};

/**
 * Runs Suite's automation tools (`suite.*`) the way chrome-devtools-mcp does, with no debugger attached.
 */
export class SuiteToolsFixture {
    constructor(private readonly page: Page) {}

    /**
     * Resolves to the tool's result as `page.evaluate` returns it: live objects, such as the services
     * of `suite.services` or the element of `suite.find`, do not survive the trip.
     */
    execute(name: string, params: Record<string, unknown> = {}): Promise<unknown> {
        // The step names the tool only: a `suite.seed` payload is too large for a step title.
        return test.step(`SuiteTools.execute(${name})`, async () => {
            await expect
                .poll(() => this.page.evaluate(listToolNames, TOOL_DISCOVERY_EVENT), {
                    message: `Suite answers devtoolstooldiscovery with ${name}; codesigned builds never answer`,
                    timeout: TOOLS_ANSWER_TIMEOUT_MS,
                })
                .toContain(name);

            return this.page.evaluate(executeTool, {
                eventName: TOOL_DISCOVERY_EVENT,
                name,
                params,
            });
        });
    }
}
