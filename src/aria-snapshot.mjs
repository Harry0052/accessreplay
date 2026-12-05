export function parseAriaSnapshot(yaml) {
  const line = String(yaml ?? '')
    .split('\n')
    .map((item) => item.trim())
    .find((item) => item.startsWith('- '));
  if (!line) return { role: '', name: '' };
  const body = line.slice(2).trim();
  const quoted = body.match(/^['"](\S+)\s+"([^"]*)"/);
  if (quoted) return { role: quoted[1].toLowerCase(), name: quoted[2] };
  const plain = body.match(/^(\S+)\s+"([^"]*)"/);
  if (plain) return { role: plain[1].toLowerCase(), name: plain[2] };
  const labelled = body.match(/^([^:]+):\s+([\s\S]+)$/);
  if (labelled) return { role: labelled[1].trim().toLowerCase(), name: labelled[2].trim() };
  const bare = body.match(/^(\S+)/);
  return { role: (bare?.[1] || '').replace(/['":]/g, '').toLowerCase(), name: '' };
}
