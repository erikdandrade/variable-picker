import { CONNECTORS, toolsForConnector } from '../components/tool-data';
import { isConnectorEnabled, setConnectorEnabled } from '../components/connector-store';

// Connections tab — enable/disable connectors. Toggling writes to the shared
// connector-store, which the Instructions tool picker reads from: an enabled
// connector becomes selectable in the picker, a disabled one disappears.

export function createConnectionsTab(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'conn';

  const head = document.createElement('div');
  head.className = 'conn__head';
  head.innerHTML = `
    <div class="conn__title">Connections</div>
    <div class="conn__desc">Connect services your persona can call during conversations. Services are grouped by connector.</div>
  `;
  root.appendChild(head);

  const list = document.createElement('div');
  list.className = 'conn__list';
  CONNECTORS.forEach(c => list.appendChild(createConnectorCard(c.id)));
  root.appendChild(list);

  return root;
}

function createConnectorCard(connectorId: string): HTMLElement {
  const connector = CONNECTORS.find(c => c.id === connectorId)!;
  const tools = toolsForConnector(connectorId);

  const card = document.createElement('div');
  card.className = 'conn-card';

  const header = document.createElement('div');
  header.className = 'conn-card__header';

  const title = document.createElement('div');
  title.className = 'conn-card__title';
  title.innerHTML = `
    <span class="conn-card__logo"><img src="${connector.logo}" alt="" /></span>
    <span class="conn-card__name">${connector.name}</span>
  `;

  const toggle = createToggle(isConnectorEnabled(connectorId), (on) => {
    setConnectorEnabled(connectorId, on);
  });
  toggle.setAttribute('aria-label', `Enable ${connector.name}`);

  header.append(title, toggle);

  const tagline = document.createElement('div');
  tagline.className = 'conn-card__tagline';
  tagline.textContent = connector.tagline;

  const toolsLabel = document.createElement('div');
  toolsLabel.className = 'conn-card__tools-label';
  toolsLabel.textContent = 'Tools';

  const tags = document.createElement('div');
  tags.className = 'conn-card__tags';
  tools.forEach(t => {
    const tag = document.createElement('span');
    tag.className = 'uni-tag';
    tag.textContent = t.name;
    tags.appendChild(tag);
  });

  card.append(header, tagline, toolsLabel, tags);
  return card;
}

// Accessible on/off switch.
function createToggle(initial: boolean, onChange: (on: boolean) => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'uni-toggle';
  btn.setAttribute('role', 'switch');
  btn.setAttribute('aria-checked', String(initial));
  btn.classList.toggle('is-on', initial);
  btn.innerHTML = '<span class="uni-toggle__knob"></span>';

  btn.addEventListener('click', () => {
    const on = btn.getAttribute('aria-checked') !== 'true';
    btn.setAttribute('aria-checked', String(on));
    btn.classList.toggle('is-on', on);
    onChange(on);
  });

  return btn;
}
