const fields = ['focusId', 'role', 'name', 'liveRegion', 'appState'];
const labels = { focusId: 'Focus', role: 'Role', name: 'Accessible name', liveRegion: 'Status text', appState: 'App state' };

export function difference(checkpoint) {
  if (!checkpoint.observed || !checkpoint.expected) return null;
  return fields.find((key) => checkpoint.expected[key] !== checkpoint.observed[key]) ?? null;
}

export function finding(build) {
  const first = build.checkpoints.find((checkpoint) => checkpoint.result === 'fail' || difference(checkpoint));
  if (build.status === 'pass') return 'Pass. No checkpoint diverged.';
  if (build.status !== 'fail' || !first) return 'Not scored as a regression: ' + build.category.replaceAll('_', ' ') + '.';
  const field = difference(first);
  return 'First failure at ' + first.stepId + (field ? ': ' + labels[field] + ' differs.' : '.');
}

function element(name, content) {
  const node = document.createElement(name);
  if (content !== undefined) node.textContent = content;
  return node;
}

async function init() {
  const status = document.querySelector('#status');
  try {
    const res = await fetch('./evidence.json', { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error('Evidence request returned ' + res.status);
    const { builds, keyboard } = await res.json();
    const select = document.querySelector('#build');
    const list = document.querySelector('#checkpoints');
    const link = document.querySelector('#manual');
    for (const build of builds) {
      const option = element('option', build.buildId.replaceAll('-', ' '));
      option.value = build.buildId;
      select.append(option);
    }
    function render() {
      const build = builds.find(({ buildId }) => buildId === select.value);
      status.textContent = finding(build);
      list.replaceChildren();
      for (const cp of build.checkpoints) {
        const li = element('li');
        const details = element('details');
        const keys = keyboard.find(({ stepId }) => stepId === cp.stepId)?.keys;
        details.append(element('summary', cp.stepId + ' · ' + cp.result + (keys ? ' · ' + keys : '')));
        if (cp.result === 'fail') details.open = true;
        const note = element('dl');
        for (const field of fields) {
          note.append(element('dt', labels[field]));
          const expected = cp.expected?.[field] || 'none';
          const observed = cp.observed?.[field] || 'none';
          note.append(element('dd', expected === observed ? observed : 'Expected: ' + expected + ' / Observed: ' + observed));
        }
        details.append(note);
        li.append(details);
        list.append(li);
      }
      link.hidden = !['control', 'focus-mutant', 'name-mutant', 'tab-loop'].includes(build.buildId);
      if (!link.hidden) link.href = './fixture/' + build.buildId + '/';
    }
    select.disabled = false;
    select.addEventListener('change', render);
    render();
  } catch {
    status.textContent = 'The browser evidence could not load. Open the full report to inspect the run.';
  }
}
if (typeof document !== 'undefined') init();
