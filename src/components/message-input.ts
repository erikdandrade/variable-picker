import { VariablePicker, Variable } from './variable-picker';

const MAX_CHARS = 160;

export function createMessageInput(container: HTMLElement): void {
  // ── Build DOM ────────────────────────────────────────────────────────────
  container.innerHTML = `
    <div class="msg-field">
      <span class="msg-field__label">Message</span>
      <div class="msg-field__editor-wrap">
        <div
          class="msg-field__editor"
          contenteditable="true"
          data-placeholder="Type your message…"
        ></div>
        <div class="msg-field__footer">
          <span class="msg-field__counter"><strong>0</strong>/${MAX_CHARS} message characters</span>
          <button class="msg-field__add-var">Add variable</button>
        </div>
      </div>
      <div class="picker"></div>
    </div>
  `;

  const field = container.querySelector<HTMLElement>('.msg-field')!;
  const editor = field.querySelector<HTMLElement>('.msg-field__editor')!;
  const counter = field.querySelector<HTMLElement>('.msg-field__counter strong')!;
  const addVarBtn = field.querySelector<HTMLButtonElement>('.msg-field__add-var')!;
  const pickerEl = field.querySelector<HTMLElement>('.picker')!;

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

  // ── Variable Picker ───────────────────────────────────────────────────────
  const picker = new VariablePicker(pickerEl, addVarBtn, insertVariable);

  // ── Insert / update variable chip ─────────────────────────────────────────
  function insertVariable(variable: Variable, existingChip?: HTMLElement): void {
    if (existingChip) {
      existingChip.querySelector('span')!.textContent = variable.placeholder;
      existingChip.dataset.varId = variable.id;
    } else {
      const chip = createChip(variable);
      insertAtCaret(chip);
    }
    updateCounter();
  }

  function createChip(variable: Variable): HTMLElement {
    const chip = document.createElement('span');
    chip.className = 'var-chip';
    chip.contentEditable = 'false';
    chip.dataset.varId = variable.id;
    chip.innerHTML = `<span>${variable.placeholder}</span>`;
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      picker.open(chip, variable.id);
    });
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
    updateCounter();
  }

  // ── Typing `{` triggers picker ───────────────────────────────────────────
  editor.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === '{') {
      e.preventDefault();
      saveSelection();
      picker.open(undefined, undefined, getCaretRect());
    }
  });

  editor.addEventListener('input', updateCounter);

  // ── Add variable button ────────────────────────────────────────────────────
  addVarBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    saveSelection();
    picker.open();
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

  // ── Character counter ─────────────────────────────────────────────────────
  function updateCounter(): void {
    const text = getPlainText(editor);
    const len = Math.min(text.length, MAX_CHARS);
    counter.textContent = String(len);
    counter.style.color = len >= MAX_CHARS * 0.9 ? 'var(--color-alert, #c9312c)' : '';
  }

  function getPlainText(el: HTMLElement): string {
    let text = '';
    el.childNodes.forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent ?? '';
      } else if ((node as HTMLElement).classList?.contains('var-chip')) {
        text += (node as HTMLElement).querySelector('span')?.textContent ?? '';
      } else {
        text += getPlainText(node as HTMLElement);
      }
    });
    return text;
  }

  updateCounter();
}
