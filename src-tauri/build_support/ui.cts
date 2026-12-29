const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const {spawnSync}: typeof import('node:child_process') = require('node:child_process');

const root = path.resolve(__dirname, '../..');
process.chdir(root);
const manifest: typeof import('../../package.json') = require('../../package.json');
const version = manifest.devDependencies.typescript;
const lock: typeof import('../../package-lock.json') = require('../../package-lock.json');
const locked = lock.packages['node_modules/typescript'].version;
if (version !== locked) throw Error('TypeScript version differs from package-lock.json');

function run(command: string, args: string[]): void {
  const result = spawnSync(command, args, {stdio:'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const compiler = 'node_modules/typescript/bin/tsc';
if (!fs.existsSync(compiler)) {
  const args = ['npm','ci','--ignore-scripts','--no-fund','--no-audit'];
  if (process.platform === 'win32') run('cmd.exe',['/d','/c',...args]);
  else run('npm',args.slice(1));
}
const local: {version: string} = require('../../node_modules/typescript/package.json');
if (local.version !== version) {
  throw Error('Unexpected local TypeScript version. Run npm ci.');
}
const out = process.argv[2] || '.ste-js';
run(process.execPath,[compiler,'--project','tsconfig.json','--outDir',out,'--pretty','false']);
