import { staleFlags } from '../src/flags.js';

const stale = staleFlags();
if (stale.length) {
  console.error(`Flags past their remove_by date, delete them: ${stale.join(', ')}`);
  process.exit(1);
}
console.log('flags ok');
