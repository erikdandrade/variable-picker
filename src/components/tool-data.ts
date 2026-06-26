import flowStudioLogo from '../assets/connectors/flow-studio.svg';
import chatbotLogo from '../assets/connectors/chatbot.svg';
import jiraLogo from '../assets/connectors/jira.svg';
import hubspotLogo from '../assets/connectors/hubspot.svg';
import audienceLogo from '../assets/connectors/audience.svg';

export interface Connector {
  id: string;
  name: string;
  /** URL to the connector's brand logo (SVG). */
  logo: string;
  /** Short one-line description shown on the Connections card. */
  tagline: string;
}

export interface Tool {
  id: string;
  name: string;
  connectorId: string;
  connectorName: string;
  /** Inherited from the parent connector. */
  logo: string;
  /** When true, selecting this tool opens a third-level flow list. */
  hasFlows: boolean;
}

export interface Flow {
  id: string;
  name: string;
}

// ─── Connectors ───────────────────────────────────────────────────────────────
export const CONNECTORS: Connector[] = [
  { id: 'flow-studio', name: 'Flow Studio', logo: flowStudioLogo, tagline: 'Trigger automated workflows and processes' },
  { id: 'chatbot',     name: 'Chatbot',     logo: chatbotLogo,    tagline: 'Trigger conversational subflows and service calls' },
  { id: 'jira',        name: 'Jira',        logo: jiraLogo,       tagline: 'Trigger conversational subflows and service calls' },
  { id: 'hubspot',     name: 'Hubspot',     logo: hubspotLogo,    tagline: 'Trigger conversational subflows and service calls' },
  { id: 'audience',    name: 'Audience',    logo: audienceLogo,   tagline: 'Access customer profile data from CDP' },
];

const CONNECTOR_BY_ID = new Map(CONNECTORS.map(c => [c.id, c]));

// Raw tool rows: [connectorId, name]
const TOOL_ROWS: [string, string][] = [
  ['flow-studio', 'Execute flows'],
  ['chatbot',     'Execute flows'],
  ['chatbot',     'External service calls'],
  ['jira',        'Find user'],
  ['jira',        'Find issue'],
  ['jira',        'Create issue'],
  ['jira',        'Update issue'],
  ['hubspot',     'Create new object'],
  ['hubspot',     'Get owner'],
  ['hubspot',     'Search object'],
  ['hubspot',     'Create a contact'],
  ['hubspot',     'Get object by ID'],
  ['hubspot',     'Update object'],
  ['hubspot',     'Add contact to list'],
  ['audience',    'Get profile'],
];

// Tools whose selection opens a third-level flow list (by tool id).
const TOOLS_WITH_FLOWS = new Set<string>([
  'flow-studio/execute-flows',
  'chatbot/execute-flows',
]);

// Build the tools array, inheriting connector name + logo.
export const TOOLS: Tool[] = TOOL_ROWS.map(([connectorId, name]) => {
  const connector = CONNECTOR_BY_ID.get(connectorId)!;
  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const id = `${connectorId}/${slug}`;
  return {
    id,
    name,
    connectorId,
    connectorName: connector.name,
    logo: connector.logo,
    hasFlows: TOOLS_WITH_FLOWS.has(id),
  };
});

export const toolsForConnector = (connectorId: string): Tool[] =>
  TOOLS.filter(t => t.connectorId === connectorId);

// ─── Flows ──────────────────────────────────────────────────────────────────
// Flow-bearing tools (Flow Studio / Chatbot "Execute flows") share this list.
const FLOW_NAMES: string[] = [
  'Abandoned cart',
  'Cart Recovery Automation',
  'Abandoned Checkout Reminder',
  'Shopping Cart Follow-Up',
  'Purchase Incentive Email',
  'Last Chance Offer',
];

const FLOWS: Flow[] = FLOW_NAMES.map(name => ({
  id: name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
  name,
}));

export const flowsForTool = (toolId: string): Flow[] =>
  TOOLS_WITH_FLOWS.has(toolId) ? FLOWS : [];
