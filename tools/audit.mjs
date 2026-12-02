import {readFile} from 'node:fs/promises';
import {report} from '../src/engine.mjs';
const [tracesPath,ticketPath] = process.argv.slice(2);
if (!tracesPath) {
  console.error('Usage: node tools/audit.mjs recordings.json [ticket.json]');
  process.exitCode = 1;
} else {
  try {
    const read = async path => JSON.parse(await readFile(path,'utf8'));
    const output = report(await read(tracesPath),ticketPath?await read(ticketPath):null);
    console.log(JSON.stringify(output,null,2));
  } catch (error) {
    console.error('Audit failed: '+error.message);
    process.exitCode = 1;
  }
}
