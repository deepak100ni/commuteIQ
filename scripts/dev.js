const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const processes = [
  {
    name: 'api',
    cwd: path.join(root, 'backend'),
    args: ['run', 'dev']
  },
  {
    name: 'web',
    cwd: path.join(root, 'frontend'),
    args: ['run', 'dev']
  }
];

let shuttingDown = false;

const children = processes.map(({ name, cwd, args }) => {
  const child = spawn(npmCommand, args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false
  });

  const prefix = `[${name}]`;
  child.stdout.on('data', data => process.stdout.write(`${prefix} ${data}`));
  child.stderr.on('data', data => process.stderr.write(`${prefix} ${data}`));
  child.on('exit', code => {
    if (shuttingDown) return;
    console.error(`${prefix} exited with code ${code}`);
    shutdown(code || 1);
  });

  return child;
});

const shutdown = code => {
  shuttingDown = true;
  children.forEach(child => {
    if (!child.killed) child.kill();
  });
  process.exit(code);
};

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
