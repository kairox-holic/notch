'use strict';

// Starts the local Electron binary without depending on npm's .bin shims.
const path = require('path');
const { spawn } = require('child_process');
const electron = require('electron');

const child = spawn(electron, ['.'], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit'
});

child.on('error', (err) => {
  console.error('Could not start Electron:', err.message);
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code == null ? 0 : code);
});
