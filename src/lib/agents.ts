export interface Agent {
	id: string;
	name: string;
	role: string;
	description: string;
	status: 'idle' | 'active' | 'busy';
	capabilities: string[];
}

export const agents: Agent[] = [
	{
		id: 'researcher',
		name: 'Researcher',
		role: 'Web Research',
		description: 'Searches the web, summarizes sources, and compiles citations for your topics.',
		status: 'idle',
		capabilities: ['web search', 'summarization', 'citation tracking']
	},
	{
		id: 'coder',
		name: 'Coder',
		role: 'Software Engineering',
		description: 'Writes, reviews, and refactors code across the stack. Good for scaffolding new features.',
		status: 'active',
		capabilities: ['svelte', 'typescript', 'debugging', 'refactoring']
	},
	{
		id: 'writer',
		name: 'Writer',
		role: 'Content Creation',
		description: 'Drafts blog posts, documentation, and marketing copy with adjustable tone.',
		status: 'idle',
		capabilities: ['copywriting', 'editing', 'tone adjustment']
	},
	{
		id: 'analyst',
		name: 'Analyst',
		role: 'Data Analysis',
		description: 'Explores datasets, finds trends, and prepares charts and reports.',
		status: 'busy',
		capabilities: ['data cleaning', 'visualization', 'statistics']
	},
	{
		id: 'designer',
		name: 'Designer',
		role: 'UI/UX Design',
		description: 'Produces layout ideas, color palettes, and component specs for your pages.',
		status: 'idle',
		capabilities: ['wireframing', 'design systems', 'accessibility']
	},
	{
		id: 'reviewer',
		name: 'Reviewer',
		role: 'Quality Assurance',
		description: 'Tests user flows, catches bugs, and verifies acceptance criteria before release.',
		status: 'idle',
		capabilities: ['test plans', 'bug triage', 'accessibility audits']
	}
];

export function getAgent(id: string) {
	return agents.find((a) => a.id === id);
}
