import { toolsForConnector, flowsForTool, type Tool, type Connector, type Flow } from './tool-data';
import { enabledConnectors, enabledTools } from './connector-store';
export type { Tool, Connector, Flow } from './tool-data';

// ─── Picker class ─────────────────────────────────────────────────────────────

type PickerView = 'root' | 'connector' | 'flow';

interface PickerState {
  view: PickerView;
  selectedConnector?: Connector;
  selectedTool?: Tool;
  searchQuery?: string;
}

export class ToolPicker {
  private el: HTMLElement;
  private triggerEl: HTMLElement;
  private state: PickerState = { view: 'root' };
  private history: PickerView[] = [];
  private onInsert: (tool: Tool, flow?: Flow) => void;
  private slideDirection: 'forward' | 'back' | null = null;

  constructor(
    container: HTMLElement,
    triggerEl: HTMLElement,
    onInsert: (t: Tool, flow?: Flow) => void
  ) {
    this.el = container;
    this.triggerEl = triggerEl;
    this.onInsert = onInsert;
    this.render();
    this.bindGlobalClose();
  }

  open(caretRect?: DOMRect): void {
    this.history = [];
    this.slideDirection = null;
    this.state = { view: 'root', searchQuery: '' };
    this.render();
    this.show(caretRect ?? this.triggerEl);
  }

  close(): void {
    this.el.classList.remove('is-open');
    this.state = { view: 'root', searchQuery: '' };
    this.history = [];
  }

  private show(anchor: HTMLElement | DOMRect): void {
    this.el.classList.add('is-open');
    this.positionNear(anchor);
  }

  private positionNear(anchor: HTMLElement | DOMRect): void {
    const rect = anchor instanceof DOMRect ? anchor : anchor.getBoundingClientRect();
    const pickerWidth = 282;
    const pickerHeight = 400;
    const gap = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const isButton = anchor instanceof HTMLElement && !anchor.classList.contains('var-chip');

    let left: number;
    if (isButton) {
      // Right-align to the button
      left = rect.right - pickerWidth;
    } else {
      // Left-align to the chip or caret
      left = rect.left;
    }
    left = Math.max(gap, Math.min(left, vw - pickerWidth - gap));
    this.el.style.left = `${left}px`;

    const spaceBelow = vh - rect.bottom - gap;

    if (spaceBelow >= pickerHeight || spaceBelow >= rect.top - gap) {
      this.el.style.top = `${rect.bottom + gap}px`;
      this.el.style.bottom = 'auto';
    } else {
      this.el.style.top = 'auto';
      this.el.style.bottom = `${vh - rect.top + gap}px`;
    }
  }

  private navigate(view: PickerView): void {
    this.history.push(this.state.view);
    this.state = { ...this.state, view };
    this.slideDirection = 'forward';
    this.render();
  }

  private back(): void {
    const prev = this.history.pop();
    if (!prev) { this.close(); return; }
    if (prev === 'root') {
      this.state = { view: 'root', searchQuery: '' };
    } else {
      this.state = { ...this.state, view: prev };
    }
    this.slideDirection = 'back';
    this.render();
  }

  private render(): void {
    this.el.innerHTML = '';
    this.el.classList.add('picker--list');
    switch (this.state.view) {
      case 'root':      this.renderRoot(); break;
      case 'connector': this.renderConnector(); break;
      case 'flow':      this.renderFlow(); break;
    }
  }

  // ── Root: search + connectors ───────────────────────────────────────────────
  private renderRoot(): void {
    const view = this.createView();

    const searchWrap = this.createSearch(this.state.searchQuery ?? '');
    view.appendChild(searchWrap);

    const input = searchWrap.querySelector('input') as HTMLInputElement;
    const listWrap = document.createElement('div');
    listWrap.className = 'picker__list';
    view.appendChild(listWrap);

    const renderList = (q: string) => {
      listWrap.innerHTML = '';
      const query = q.toLowerCase().trim();

      // Only connectors enabled on the Connections tab are selectable here.
      const connectors = enabledConnectors();

      if (connectors.length === 0) {
        this.renderNoResults(listWrap, 'No connections enabled');
        return;
      }

      if (query.length > 0) {
        // Search across all enabled tools (match tool name or connector name)
        const results = enabledTools().filter(
          t => t.name.toLowerCase().includes(query) ||
               t.connectorName.toLowerCase().includes(query)
        );
        if (results.length === 0) {
          this.renderNoResults(listWrap);
        } else {
          results.forEach(t => listWrap.appendChild(this.createToolItem(t)));
        }
      } else {
        // Show enabled connectors
        connectors.forEach(c => listWrap.appendChild(this.createConnectorItem(c)));
      }
    };

    input.addEventListener('input', () => {
      this.state.searchQuery = input.value;
      renderList(input.value);
    });
    input.addEventListener('focus', () => searchWrap.classList.add('is-focused'));
    input.addEventListener('blur', () => searchWrap.classList.remove('is-focused'));

    renderList(this.state.searchQuery ?? '');

    this.el.appendChild(view);
  }

  // ── Connector tool list ──────────────────────────────────────────────────────
  private renderConnector(): void {
    const connector = this.state.selectedConnector!;
    const view = this.createView();
    view.appendChild(this.createBack());

    const list = document.createElement('div');
    list.className = 'picker__list';

    toolsForConnector(connector.id).forEach(t => list.appendChild(this.createToolItem(t)));

    view.appendChild(list);
    this.el.appendChild(view);
  }

  // ── Flow list (third level) ──────────────────────────────────────────────────
  private renderFlow(): void {
    const tool = this.state.selectedTool!;
    const view = this.createView();
    view.appendChild(this.createBack());

    const list = document.createElement('div');
    list.className = 'picker__list';

    flowsForTool(tool.id).forEach(f => list.appendChild(this.createFlowItem(tool, f)));

    view.appendChild(list);
    this.el.appendChild(view);
  }

  // ── Items ─────────────────────────────────────────────────────────────────────
  private createConnectorItem(c: Connector): HTMLElement {
    const item = document.createElement('div');
    item.className = 'picker__item picker__item--connector';
    item.innerHTML = `
      <div class="picker__logo"><img src="${c.logo}" alt="" /></div>
      <div class="picker__item__text">
        <div class="picker__item__name">${c.name}</div>
      </div>
      <i class="fa-solid fa-arrow-right picker__item__arrow"></i>
    `;
    item.addEventListener('click', () => {
      this.state.selectedConnector = c;
      this.navigate('connector');
    });
    return item;
  }

  private createToolItem(t: Tool): HTMLElement {
    const item = document.createElement('div');
    item.className = 'picker__item picker__item--tool';
    item.innerHTML = `
      <div class="picker__logo"><img src="${t.logo}" alt="" /></div>
      <div class="picker__item__text">
        <div class="picker__item__name">${t.name}</div>
        <div class="picker__item__sub">${t.connectorName}</div>
      </div>
      ${t.hasFlows ? '<i class="fa-solid fa-arrow-right picker__item__arrow"></i>' : ''}
    `;
    item.addEventListener('click', () => {
      if (t.hasFlows) {
        this.state.selectedTool = t;
        this.navigate('flow');
        return;
      }
      this.onInsert(t);
      this.close();
    });
    return item;
  }

  // Flow row: tool's logo, flow name as title, the tool name as subtitle.
  private createFlowItem(tool: Tool, flow: Flow): HTMLElement {
    const item = document.createElement('div');
    item.className = 'picker__item picker__item--tool';
    item.innerHTML = `
      <div class="picker__logo"><img src="${tool.logo}" alt="" /></div>
      <div class="picker__item__text">
        <div class="picker__item__name">${flow.name}</div>
        <div class="picker__item__sub">Execute flow</div>
      </div>
    `;
    item.addEventListener('click', () => {
      this.onInsert(tool, flow);
      this.close();
    });
    return item;
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private renderNoResults(container: HTMLElement, message = 'No tools found'): void {
    const wrap = document.createElement('div');
    wrap.className = 'picker__empty';
    const msg = document.createElement('div');
    msg.className = 'picker__empty__msg';
    msg.textContent = message;
    wrap.append(msg);
    container.appendChild(wrap);
  }

  private createView(): HTMLElement {
    const v = document.createElement('div');
    const dir = this.slideDirection;
    this.slideDirection = null;
    v.className = `picker__view is-active${dir ? ` slide-${dir}` : ''}`;
    return v;
  }

  private createBack(): HTMLElement {
    const btn = document.createElement('button');
    btn.className = 'picker__back';
    btn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> Back';
    btn.addEventListener('click', () => this.back());
    return btn;
  }

  private createSearch(value: string): HTMLElement {
    const wrap = document.createElement('div');
    wrap.className = 'picker__search';
    wrap.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Search';
    input.value = value;
    wrap.appendChild(input);
    return wrap;
  }

  private bindGlobalClose(): void {
    document.addEventListener('click', (e) => {
      // composedPath() preserves the original propagation path even after
      // render() detaches the clicked element via innerHTML = ''
      if (e.composedPath().includes(this.el)) return;
      const target = e.target as HTMLElement;
      if (target.closest?.('.msg-field__add-var')) return;
      if (target.closest?.('.var-chip')) return;
      this.close();
    });
  }
}
