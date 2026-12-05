// VELA DRIFT — the discovery log: every survey writes one entry.
// One clear job: the record of what was found, in mission time order.
export function createLog() {
  return { entries: [] };
}

export function logDiscovery(log, clockSeconds, site, reward) {
  const entry = {
    time: formatClock(clockSeconds),
    site: site.name,
    text: site.find,
    reward,
  };
  log.entries.push(entry);
  return entry;
}

export function logNote(log, clockSeconds, text) {
  log.entries.push({ time: formatClock(clockSeconds), site: 'KESTREL', text, reward: null });
}

export function formatClock(totalSeconds) {
  const total = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
