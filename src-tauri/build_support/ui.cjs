const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '../..');
process.chdir(root);
const version = require('../../package.json').devDependencies.typescript;
const locked = require('../../package-lock.json').packages['node_modules/typescript'].version;
if (version !== locked) throw Error('TypeScript version differs from package-lock.json');

function run(command, args) {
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
if (require('../../node_modules/typescript/package.json').version !== version) {
  throw Error('Unexpected local TypeScript version. Run npm ci.');
}
const out = process.argv[2] || '.ste-js';
run(process.execPath,[compiler,'--project','tsconfig.json','--outDir',out,'--pretty','false']);
