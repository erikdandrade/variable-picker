import { createMessageInput } from '../components/message-input';

// Instructions tab. The "Behavioral Instructions" field reuses the shared
// message-input component (editor + slash tool picker + committed-items list).
// Suggestions and Guardrails are page-level concerns built around it.

const ROLE_DEFINITION =
  'You are an e-commerce support assistant. You help customers with product ' +
  'information, pricing, order tracking, returns, and purchase decisions.';

const FALLBACK_TEXT =
  'If you cannot find specific information or if the customer has a more complex ' +
  'issue, politely explain that the problem will be escalated to a team member who ' +
  'will reach out:\n' +
  '    - "I\'m sorry I couldn\'t resolve this for you right now. I will escalate this ' +
  'issue to a team member, and they will get in touch with you."';

const PREADDED_INSTRUCTIONS = [
  'You may combine product features and price in one response.',
  'Prioritize helping the customer move toward purchase resolution.',
  'Provide actionable next steps when possible.',
  'Encourage feedback to enhance product offerings and customer satisfaction.',
];

const SUGGESTIONS = [
  "Always confirm the customer's order number before sharing tracking details.",
  'Offer a relevant upsell when the customer is close to checkout.',
];

const PREADDED_GUARDRAILS = [
  'Do not discuss competitor pricing or products.',
  'Never share internal discount codes that were not explicitly approved.',
  'Avoid giving legal, medical, or financial advice.',
];

export function createInstructionsTab(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'instr';

  // ── Header ────────────────────────────────────────────────────────────────
  const head = document.createElement('div');
  head.className = 'instr__head';
  head.innerHTML = `
    <div class="instr__head-title">Describe and give instructions to your Persona</div>
    <button type="button" class="uni-btn uni-btn--secondary">Select a Persona template</button>
  `;
  root.appendChild(head);

  // ── Role definition ─────────────────────────────────────────────────────────
  root.appendChild(field('Role definition', textarea(ROLE_DEFINITION, 'instr__role')));

  // ── Behavioral Instructions ─────────────────────────────────────────────────
  const behavioral = document.createElement('div');
  behavioral.className = 'instr__section';
  behavioral.innerHTML = `
    <div class="instr__section-title">Behavioral Instructions</div>
    <div class="instr__section-desc">Add instructions that define how the bot should behave. Click a suggestion or type your own.</div>
  `;

  const inputMount = document.createElement('div');
  behavioral.appendChild(inputMount);
  root.appendChild(behavioral);

  const input = createMessageInput(inputMount, {
    label: '',
    placeholder: 'Type and add instructions',
    hint: '/ to add tool',
    rulesLabel: 'Added instructions',
  });

  // Suggestions sit between the editor and the added-instructions list.
  const suggestions = buildSuggestions((text) => input.addInstruction(text));
  const rules = inputMount.querySelector('.rules');
  rules?.parentElement?.insertBefore(suggestions, rules);

  // Seed in reverse: each addInstruction prepends (newest-first), so reversing
  // keeps the pre-added items displayed in their written order.
  [...PREADDED_INSTRUCTIONS].reverse().forEach(t => input.addInstruction(t));

  // ── Guardrails ──────────────────────────────────────────────────────────────
  root.appendChild(buildGuardrails());

  // ── Fallback / Error Handling ────────────────────────────────────────────────
  root.appendChild(field('Fallback / Error Handling', textarea(FALLBACK_TEXT, 'instr__fallback')));

  return root;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function field(labelText: string, control: HTMLElement): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'instr__field';
  const label = document.createElement('div');
  label.className = 'instr__field-label';
  label.textContent = labelText;
  wrap.append(label, control);
  return wrap;
}

function textarea(value: string, className: string): HTMLTextAreaElement {
  const ta = document.createElement('textarea');
  ta.className = `uni-textarea ${className}`;
  ta.value = value;
  ta.rows = 3;
  return ta;
}

function buildSuggestions(onAdd: (text: string) => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'instr__suggestions';

  const label = document.createElement('div');
  label.className = 'instr__suggestions-label';
  label.textContent = 'Suggestions';
  wrap.appendChild(label);

  SUGGESTIONS.forEach(text => {
    const row = document.createElement('div');
    row.className = 'suggestion';

    const span = document.createElement('span');
    span.className = 'suggestion__text';
    span.textContent = text;

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'uni-btn uni-btn--secondary suggestion__add';
    add.textContent = 'Add';
    add.addEventListener('click', () => {
      onAdd(text);
      row.remove(); // consumed
      if (!wrap.querySelector('.suggestion')) label.remove();
    });

    row.append(span, add);
    wrap.appendChild(row);
  });

  return wrap;
}

function buildGuardrails(): HTMLElement {
  const section = document.createElement('div');
  section.className = 'instr__section';
  section.innerHTML = `
    <div class="instr__section-title">Guardrails</div>
    <div class="instr__section-desc">Control what the AI should or should not talk about.</div>
  `;

  const inputRow = document.createElement('div');
  inputRow.className = 'guardrail-input';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'uni-input';
  input.placeholder = 'Type and add rule';
  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'uni-btn uni-btn--secondary';
  addBtn.textContent = 'Add Rule';
  inputRow.append(input, addBtn);
  section.appendChild(inputRow);

  const listLabel = document.createElement('div');
  listLabel.className = 'instr__field-label instr__rules-label';
  listLabel.textContent = 'Rules added';
  section.appendChild(listLabel);

  const list = document.createElement('div');
  list.className = 'guardrail-list';
  section.appendChild(list);

  const addRule = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const row = document.createElement('div');
    row.className = 'guardrail';
    const span = document.createElement('span');
    span.className = 'guardrail__text';
    span.textContent = trimmed;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'guardrail__remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => row.remove());
    row.append(span, remove);
    list.appendChild(row);
  };

  addBtn.addEventListener('click', () => {
    addRule(input.value);
    input.value = '';
    input.focus();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addBtn.click();
    }
  });

  PREADDED_GUARDRAILS.forEach(addRule);

  return section;
}
