import { createInstructionsTab } from './tab-instructions';
import { createConnectionsTab } from './tab-connections';
import { createStubTab } from './tab-stub';

// Setup Persona screen — Focus Mode → Full Width (see design_guidelines/Layout.md).
// A fixed stepper header, a centered content column with the page title, the
// four tabs, and a uni-box panel whose content swaps per active tab.

type TabId = 'knowledge' | 'instructions' | 'settings' | 'connections';

const TABS: { id: TabId; label: string }[] = [
  { id: 'knowledge',    label: 'Knowledge' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'settings',     label: 'Settings' },
  { id: 'connections',  label: 'Connections' },
];

export function createSetupPersona(container: HTMLElement): void {
  container.innerHTML = `
    <div class="persona">
      <header class="persona__stepper">
        <button type="button" class="persona__back">
          <i class="fa-solid fa-arrow-left"></i>
          <span>Back to Personas</span>
        </button>
        <div class="persona__actions">
          <button type="button" class="uni-btn uni-btn--secondary persona__train">
            <i class="fa-regular fa-circle-question"></i>
            <span>Train</span>
          </button>
          <button type="button" class="uni-btn uni-btn--secondary">
            <i class="fa-regular fa-paper-plane"></i>
            <span>Test Persona</span>
          </button>
        </div>
      </header>
      <div class="persona__body">
        <div class="persona__content">
          <h1 class="persona__title">Setup your Persona</h1>
          <nav class="persona-tabs" role="tablist"></nav>
          <div class="uni-box">
            <div class="uni-box-content"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  const tabsNav = container.querySelector<HTMLElement>('.persona-tabs')!;
  const panel = container.querySelector<HTMLElement>('.uni-box-content')!;

  let active: TabId = 'instructions';

  function renderTabContent(): void {
    panel.innerHTML = '';
    let content: HTMLElement;
    switch (active) {
      case 'instructions':
        content = createInstructionsTab();
        break;
      case 'connections':
        content = createConnectionsTab();
        break;
      case 'knowledge':
        content = createStubTab('Knowledge base', 'Add documents and sources your persona can draw on.');
        break;
      case 'settings':
        content = createStubTab('Settings', 'Configure model, tone, and conversation behavior.');
        break;
    }
    panel.appendChild(content);
  }

  function selectTab(id: TabId): void {
    if (id === active) return;
    active = id;
    updateTabStates();
    renderTabContent();
  }

  function updateTabStates(): void {
    tabsNav.querySelectorAll<HTMLElement>('.persona-tab').forEach(btn => {
      const on = btn.dataset.tab === active;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
  }

  TABS.forEach(({ id, label }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'persona-tab';
    btn.setAttribute('role', 'tab');
    btn.dataset.tab = id;
    btn.textContent = label;
    btn.addEventListener('click', () => selectTab(id));
    tabsNav.appendChild(btn);
  });

  updateTabStates();
  renderTabContent();
}
