// Static placeholder for tabs that are out of functional scope
// (Knowledge, Settings). Renders a light frame so tab navigation feels
// complete without implementing behavior.

export function createStubTab(title: string, description: string): HTMLElement {
  const root = document.createElement('div');
  root.className = 'stub';
  root.innerHTML = `
    <div class="stub__title">${title}</div>
    <div class="stub__desc">${description}</div>
    <div class="stub__placeholder">
      <i class="fa-solid fa-screwdriver-wrench"></i>
      <span>This section is not part of the current build.</span>
    </div>
  `;
  return root;
}
