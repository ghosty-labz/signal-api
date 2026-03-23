import { getAgentByName, routeAgentRequest } from 'agents';

export { ResearchAgent } from './agent';
export { ResearchWorkflow } from './workflow';

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		// Route WebSocket connections to /agents/research-agent/{name}
		const agentResponse = await routeAgentRequest(request, env);
		if (agentResponse) return agentResponse;

		// HTTP API for starting research tasks
		if (request.method === 'POST' && url.pathname === '/research') {
			const { task, agentId } = await request.json<{
				task: string;
				agentId?: string;
			}>();

			// Get agent instance by name (creates if doesn't exist)
			const agent = await getAgentByName(env.ResearchAgent, agentId ?? 'default');

			// Start the research workflow via RPC
			const result = await agent.startResearch(task);
			return Response.json(result);
		}

		// Check workflow status
		if (url.pathname === '/status') {
			const instanceId = url.searchParams.get('instanceId');
			const agentId = url.searchParams.get('agentId') ?? 'default';

			if (!instanceId) {
				return Response.json({ error: 'instanceId required' }, { status: 400 });
			}

			const agent = await getAgentByName(env.ResearchAgent, agentId);
			const status = await agent.getResearchStatus(instanceId);

			return Response.json(status);
		}

		return new Response('POST /research with { task } to start', {
			status: 400,
		});
	},
} satisfies ExportedHandler<Env>;
