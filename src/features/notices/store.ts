import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export type Subscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};
export type Notice = { id: string; title: string; body: string };
type PushState = { subscriptions: Subscription[]; notices: Notice[] };

const directory = join(process.cwd(), '.push-demo');
const path = join(directory, 'state.json');

export function readPushState(): PushState {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { subscriptions: [], notices: [] };
  }
}

// The demo stores its state on one Next.js server.
export function updatePushState(update: (state: PushState) => void) {
  const state = readPushState();
  update(state);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporary = join(directory, 'state.tmp');
  writeFileSync(temporary, JSON.stringify(state), { mode: 0o600 });
  renameSync(temporary, path);
  return state;
}
