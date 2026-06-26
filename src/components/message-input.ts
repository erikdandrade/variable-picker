import { ToolPicker, Tool, Flow } from './tool-picker';

export interface MessageInputOptions {
  /** Field label above the editor. */
  label?: string;
  /** Placeholder shown in the empty editor. */
  placeholder?: string;
  /** Text of the inline hint button (also opens the picker). */
  hint?: string;
  /** Label above the committed-items list. */
  rulesLabel?: string;
}

export interface MessageInputHandle {
  /** Commit a piece of text as an item in the list (used by suggestions). */
  addInstruction(text: string): void;
}

export function createMessageInput(
  container: HTMLElement,
  options: MessageInputOptions = {}
): MessageInputHandle {
  const {
    label = 'Instruction',
    placeholder = 'Type an instruction, / to add a tool…',
    hint = '/ to add tool',
    rulesLabel = 'Rules added',
  } = options;

  // ── Build DOM ────────────────────────────────────────────────────────────
  container.innerHTML = `
    <div class="msg-field">
      <span class="msg-field__label">${label}</span>
      <div class="msg-field__field">
        <div
          class="msg-field__editor"
          contenteditable="true"
          data-placeholder="${placeholder}"
        ></div>
        <button class="msg-field__hint" type="button">${hint}</button>
        <button class="msg-field__add" type="button">Add</button>
      </div>
      <div class="picker"></div>
      <div class="rules" hidden>
        <span class="rules__label">${rulesLabel}</span>
        <div class="rules__list"></div>
      </div>
    </div>
  `;

  const field = container.querySelector<HTMLElement>('.msg-field')!;
  const fieldRow = field.querySelector<HTMLElement>('.msg-field__field')!;
  const editor = field.querySelector<HTMLElement>('.msg-field__editor')!;
  const hintBtn = field.querySelector<HTMLButtonElement>('.msg-field__hint')!;
  const addBtn = field.querySelector<HTMLButtonElement>('.msg-field__add')!;
  const pickerEl = field.querySelector<HTMLElement>('.picker')!;
  const rulesSection = field.querySelector<HTMLElement>('.rules')!;
  const rulesList = field.querySelector<HTMLElement>('.rules__list')!;

  let savedRange: Range | null = null;

  function saveSelection(): void {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const r = sel.getRangeAt(0);
      if (editor.contains(r.commonAncestorContainer)) {
        savedRange = r.cloneRange();
      }
    }
  }

  // ── Tool Picker ────────────────────────────────────────────────────────────
  const picker = new ToolPicker(pickerEl, hintBtn, insertTool);

  // ── Insert tool pill ──────────────────────────────────────────────────────
  function insertTool(tool: Tool, flow?: Flow): void {
    const chip = createChip(tool, flow);
    insertAtCaret(chip);
    syncControls();
  }

  function createChip(tool: Tool, flow?: Flow): HTMLElement {
    const chip = document.createElement('span');
    chip.className = 'tool-chip';
    chip.contentEditable = 'false';
    chip.dataset.toolId = tool.id;

    // Tool's brand logo, scaled to chip size, so the executed tool is
    // identifiable both while composing and after the instruction is saved.
    const icon = document.createElement('span');
    icon.className = 'tool-chip__icon';
    const img = document.createElement('img');
    img.src = tool.logo;
    img.alt = '';
    icon.appendChild(img);

    const label = document.createElement('span');
    label.className = 'tool-chip__label';
    if (flow) {
      chip.dataset.flowId = flow.id;
      label.textContent = `Execute flow (${flow.name})`;
    } else {
      label.textContent = tool.name;
    }

    chip.append(icon, label);
    return chip;
  }

  // ── Caret insertion ────────────────────────────────────────────────────────
  function insertAtCaret(node: Node): void {
    editor.focus();
    const sel = window.getSelection()!;

    let range: Range;
    if (savedRange) {
      range = savedRange;
      savedRange = null;
    } else if (sel.rangeCount > 0 && editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      range = sel.getRangeAt(0);
    } else {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }

    sel.removeAllRanges();
    sel.addRange(range);

    range.deleteContents();
    range.insertNode(node);
    const space = document.createTextNode(' ');
    range.setStartAfter(node);
    range.insertNode(space);
    range.setStartAfter(space);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // ── Compose → commit ────────────────────────────────────────────────────────
  function composedText(): string {
    // Tool pills flatten to their plain text (the tool name); free text stays.
    return (editor.textContent ?? '').replace(/​/g, '').replace(/\s+/g, ' ').trim();
  }

  // Clone the editor's live content (free text + chips) so a committed
  // instruction keeps its tool chips — logo included — instead of flattening
  // everything to plain text.
  function composedContent(): DocumentFragment {
    const frag = document.createDocumentFragment();
    editor.childNodes.forEach(node => frag.appendChild(node.cloneNode(true)));

    frag.childNodes.forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent = (node.textContent ?? '').replace(/​/g, '');
      }
    });

    const trimEdge = (pick: () => ChildNode | null): void => {
      let edge = pick();
      while (edge && edge.nodeType === Node.TEXT_NODE && !(edge.textContent ?? '').trim()) {
        frag.removeChild(edge);
        edge = pick();
      }
    };
    trimEdge(() => frag.lastChild);
    trimEdge(() => frag.firstChild);

    return frag;
  }

  function hasContent(): boolean {
    return composedText().length > 0;
  }

  function syncControls(): void {
    fieldRow.classList.toggle('has-content', hasContent());
  }

  function commitRule(): void {
    if (!hasContent()) return;
    addRule(composedContent());
    editor.innerHTML = '';
    syncControls();
    editor.focus();
  }

  function addRule(content: string | Node): void {
    const rule = document.createElement('div');
    rule.className = 'rule';

    const span = document.createElement('span');
    span.className = 'rule__text';
    if (typeof content === 'string') span.textContent = content;
    else span.appendChild(content);

    const remove = document.createElement('button');
    remove.className = 'rule__remove';
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove rule');
    remove.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    remove.addEventListener('click', () => {
      rule.remove();
      if (!rulesList.children.length) rulesSection.hidden = true;
    });

    rule.append(span, remove);
    rulesList.prepend(rule); // newest instruction first
    rulesSection.hidden = false;
  }

  // ── Typing `/` triggers picker; Enter commits; stay single-line ─────────────
  editor.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRule();
      return;
    }
    if (e.key === '/') {
      e.preventDefault();
      saveSelection();
      picker.open(getCaretRect());
    }
  });

  editor.addEventListener('input', syncControls);

  // ── Controls ────────────────────────────────────────────────────────────────
  hintBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    saveSelection();
    picker.open();
  });

  addBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    commitRule();
  });

  // ── Caret position ────────────────────────────────────────────────────────
  function getCaretRect(): DOMRect | undefined {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return undefined;
    const range = sel.getRangeAt(0).cloneRange();
    range.collapse(true);
    const probe = document.createElement('span');
    probe.textContent = '​';
    range.insertNode(probe);
    const rect = probe.getBoundingClientRect();
    probe.parentNode?.removeChild(probe);
    return rect;
  }

  syncControls();

  return {
    addInstruction(text: string): void {
      const trimmed = text.trim();
      if (trimmed) addRule(trimmed);
    },
  };
}
