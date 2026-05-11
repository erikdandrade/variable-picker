import { CATEGORIES, VARIABLES, MY_VARIABLE_IDS, type Variable, type Category } from './variable-data';
export type { Variable, Category } from './variable-data';

// ─── Picker class ─────────────────────────────────────────────────────────────

type PickerView = 'root' | 'category' | 'mine' | 'detail' | 'create';

interface PickerState {
  view: PickerView;
  selectedCategory?: Category;
  selectedVariable?: Variable;
  isUpdateMode?: boolean;
  editingChip?: HTMLElement;
  searchQuery?: string;
}

export class VariablePicker {
  private el: HTMLElement;
  private triggerEl: HTMLElement;
  private state: PickerState = { view: 'root' };
  private history: PickerView[] = [];
  private onInsert: (variable: Variable, chip?: HTMLElement) => void;
  private slideDirection: 'forward' | 'back' | null = null;
  private sampleValues = new Map<string, string>();

  constructor(
    container: HTMLElement,
    triggerEl: HTMLElement,
    onInsert: (v: Variable, chip?: HTMLElement) => void
  ) {
    this.el = container;
    this.triggerEl = triggerEl;
    this.onInsert = onInsert;
    this.render();
    this.bindGlobalClose();
  }

  open(fromChip?: HTMLElement, existingVarId?: string, caretRect?: DOMRect): void {
    this.history = [];
    this.slideDirection = null;
    if (fromChip && existingVarId) {
      const variable = VARIABLES.find(v => v.id === existingVarId);
      if (variable) {
        fromChip.classList.add('is-selected');
        this.state = { view: 'detail', selectedVariable: variable, isUpdateMode: true, editingChip: fromChip };
        this.render();
        this.show(fromChip);
        return;
      }
    }
    this.state = { view: 'root', searchQuery: '' };
    this.render();
    this.show(caretRect ?? this.triggerEl);
  }

  close(): void {
    this.el.classList.remove('is-open');
    if (this.state.editingChip) {
      this.state.editingChip.classList.remove('is-selected');
    }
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
      // Right-align to the button (original behaviour)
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
    const isListView = this.state.view === 'root' || this.state.view === 'category' || this.state.view === 'mine';
    this.el.classList.toggle('picker--list', isListView);
    switch (this.state.view) {
      case 'root':    this.renderRoot(); break;
      case 'category': this.renderCategory(); break;
      case 'mine':    this.renderMine(); break;
      case 'detail':  this.renderDetail(); break;
      case 'create':  this.renderCreate(); break;
    }
  }

  // ── Root: search + categories ──────────────────────────────────────────────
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

      if (query.length > 0) {
        // Search across all variables
        const results = VARIABLES.filter(v => v.name.toLowerCase().includes(query));
        if (results.length === 0) {
          this.renderNoResults(listWrap, q);
        } else {
          results.forEach(v => listWrap.appendChild(this.createVarItem(v, () => this.openDetail(v))));
        }
      } else {
        // Show categories
        CATEGORIES.forEach(cat => {
          const item = this.createItem(cat.icon, cat.name, '', true);
          item.addEventListener('click', () => {
            this.state.selectedCategory = cat;
            this.navigate(cat.id === 'mine' ? 'mine' : 'category');
          });
          listWrap.appendChild(item);
        });
      }
    };

    input.addEventListener('input', () => {
      this.state.searchQuery = input.value;
      renderList(input.value);
      const isFocused = document.activeElement === input;
      searchWrap.classList.toggle('is-focused', isFocused);
    });
    input.addEventListener('focus', () => searchWrap.classList.add('is-focused'));
    input.addEventListener('blur', () => searchWrap.classList.remove('is-focused'));

    renderList(this.state.searchQuery ?? '');

    this.el.appendChild(view);
    if (this.state.searchQuery === '') {
      // Don't auto-focus to prevent accidental typing
    }
  }

  // ── Category variable list ─────────────────────────────────────────────────
  private renderCategory(): void {
    const cat = this.state.selectedCategory!;
    const view = this.createView();
    view.appendChild(this.createBack());

    const list = document.createElement('div');
    list.className = 'picker__list';

    const vars = VARIABLES.filter(v => v.categoryId === cat.id);
    vars.forEach(v => {
      const item = this.createCategoryVarItem(v);
      item.addEventListener('click', () => this.openDetail(v));
      list.appendChild(item);
    });

    view.appendChild(list);
    this.el.appendChild(view);
  }

  private createCategoryVarItem(v: Variable): HTMLElement {
    const item = document.createElement('div');
    item.className = 'picker__item picker__item--mine';
    item.innerHTML = `
      <div class="picker__item__icon">
        <i class="fa-solid ${v.icon}"></i>
      </div>
      <div class="picker__item__text">
        <div class="picker__item__name">${v.name}</div>
        <div class="picker__item__sub">${v.placeholder}</div>
      </div>
    `;
    return item;
  }

  // ── My Variables ───────────────────────────────────────────────────────────
  private renderMine(): void {
    const view = this.createView();
    view.appendChild(this.createBack());

    const mine = VARIABLES.filter(v => MY_VARIABLE_IDS.has(v.id));

    if (mine.length === 0) {
      // Empty state
      const empty = document.createElement('div');
      empty.className = 'picker__mine-empty';
      empty.innerHTML = `
        <div class="picker__mine-empty__icon"><i class="fa-regular fa-star"></i></div>
        <span class="picker__mine-empty__msg">No custom variables yet.<br>Create one below.</span>
      `;
      view.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'picker__list';
      mine.forEach(v => {
        const item = this.createMineItem(v);
        item.addEventListener('click', () => this.openDetail(v));
        list.appendChild(item);
      });
      view.appendChild(list);
    }

    const footer = document.createElement('div');
    footer.className = 'picker__my-footer';
    const btn = document.createElement('button');
    btn.className = 'picker__cta--new-var';
    btn.textContent = 'New Variable';
    btn.addEventListener('click', () => {
      this.state.selectedVariable = undefined;
      this.state.searchQuery = '';
      this.navigate('create');
    });
    footer.appendChild(btn);
    view.appendChild(footer);

    this.el.appendChild(view);
  }

  private createMineItem(v: Variable): HTMLElement {
    const item = document.createElement('div');
    item.className = 'picker__item picker__item--mine';
    item.innerHTML = `
      <div class="picker__item__icon">
        <i class="fa-regular fa-star"></i>
      </div>
      <div class="picker__item__text">
        <div class="picker__item__name">${v.name}</div>
        <div class="picker__item__sub">My variables</div>
      </div>
    `;
    return item;
  }

  // ── Variable detail ────────────────────────────────────────────────────────
  private renderDetail(): void {
    const v = this.state.selectedVariable!;
    const isUpdate = !!this.state.isUpdateMode;

    const view = this.createView();
    view.appendChild(this.createBack());

    const body = document.createElement('div');
    body.className = 'picker__detail';

    const title = document.createElement('div');
    title.className = 'picker__detail-name';
    title.textContent = v.name;
    body.appendChild(title);

    const field = document.createElement('div');
    field.className = 'picker__detail-field';
    const lbl = document.createElement('label');
    lbl.className = 'picker__detail-label';
    lbl.textContent = 'Sample value';
    const inp = document.createElement('input');
    inp.className = 'picker__detail-input';
    inp.value = this.sampleValues.get(v.id) ?? v.sampleValue ?? '';
    inp.placeholder = 'Sample of this variable';
    field.append(lbl, inp);
    body.appendChild(field);

    const ctaLabel = isUpdate ? 'Update Variable' : 'Select Variable';
    const cta = this.createCta(ctaLabel, 'primary');
    cta.addEventListener('click', () => {
      this.sampleValues.set(v.id, inp.value);
      const updated: Variable = { ...v, sampleValue: inp.value };
      this.onInsert(updated, this.state.editingChip);
      this.close();
    });
    body.appendChild(cta);

    view.appendChild(body);
    this.el.appendChild(view);
  }

  // ── Create Variable ────────────────────────────────────────────────────────
  private renderCreate(): void {
    const query = this.state.searchQuery ?? '';
    const view = this.createView();
    view.appendChild(this.createBack());

    const body = document.createElement('div');
    body.className = 'picker__detail';

    // Name input with { } decoration
    const nameField = document.createElement('div');
    nameField.className = 'picker__detail-field';
    const nameWrap = document.createElement('div');
    nameWrap.className = 'picker__var-name-wrap';
    const open = document.createElement('span');
    open.textContent = '{';
    const nameInput = document.createElement('input');
    nameInput.value = query;
    nameInput.placeholder = 'Variable name';
    const close = document.createElement('span');
    close.textContent = '}';
    nameWrap.append(open, nameInput, close);
    nameField.appendChild(nameWrap);
    body.appendChild(nameField);

    // Sample value
    const sampleField = document.createElement('div');
    sampleField.className = 'picker__detail-field';
    const sLbl = document.createElement('label');
    sLbl.className = 'picker__detail-label';
    sLbl.textContent = 'Sample value';
    const sInp = document.createElement('input');
    sInp.className = 'picker__detail-input';
    sInp.placeholder = 'Sample of this variable';
    sampleField.append(sLbl, sInp);
    body.appendChild(sampleField);

    // Description
    const descField = document.createElement('div');
    descField.className = 'picker__detail-field';
    const dLbl = document.createElement('label');
    dLbl.className = 'picker__detail-label';
    dLbl.textContent = 'Description';
    const dInp = document.createElement('input');
    dInp.className = 'picker__detail-input';
    dInp.placeholder = 'Describe this variable';
    descField.append(dLbl, dInp);
    body.appendChild(descField);

    const cta = this.createCta('Create Variable', 'primary');
    cta.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) { nameInput.focus(); return; }
      const slug = name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
      const newVar: Variable = {
        id: `custom-${Date.now()}`,
        name,
        placeholder: `{${slug}}`,
        category: 'My variables',
        categoryId: 'mine',
        icon: 'fa-star',
        sampleValue: sInp.value,
        description: dInp.value,
      };
      MY_VARIABLE_IDS.add(newVar.id);
      VARIABLES.push(newVar);
      this.onInsert(newVar);
      this.close();
    });
    body.appendChild(cta);

    view.appendChild(body);
    this.el.appendChild(view);
    nameInput.focus();
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private openDetail(v: Variable): void {
    this.state.selectedVariable = v;
    this.state.isUpdateMode = false;
    this.state.editingChip = undefined;
    this.navigate('detail');
  }

  private renderNoResults(container: HTMLElement, query: string): void {
    const wrap = document.createElement('div');
    wrap.className = 'picker__empty';
    const msg = document.createElement('div');
    msg.className = 'picker__empty__msg';
    msg.textContent = 'No variables found';
    const btn = this.createCta('Create Variable', 'ghost');
    btn.addEventListener('click', () => {
      this.state.searchQuery = query;
      this.navigate('create');
    });
    wrap.append(msg, btn);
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

  private createItem(icon: string, name: string, sub: string, showArrow = false): HTMLElement {
    const item = document.createElement('div');
    item.className = 'picker__item';
    item.innerHTML = `
      <div class="picker__item__icon"><i class="fa-solid ${icon}"></i></div>
      <div class="picker__item__text">
        <div class="picker__item__name">${name}</div>
        ${sub ? `<div class="picker__item__sub">${sub}</div>` : ''}
      </div>
      ${showArrow ? '<i class="fa-solid fa-chevron-right picker__item__arrow"></i>' : ''}
    `;
    return item;
  }

  private createVarItem(v: Variable, onClick: () => void): HTMLElement {
    const item = this.createItem(v.icon, v.name, v.category);
    item.addEventListener('click', onClick);
    return item;
  }

  private createCta(label: string, variant: 'primary' | 'ghost'): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = `picker__cta picker__cta--${variant}`;
    btn.textContent = label;
    return btn;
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
