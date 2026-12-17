// Shared settings for the turtle page tests (headless Chrome through puppeteer-core).
// Change the paths with environment variables instead of editing the tests:
//   TURTLE_URL   page under test           (default http://127.0.0.1:8099/turtle/, the local server of the repo root)
//   TURTLE_OUT   where screenshots/files go (default tests/out/, ignored by git)
//   PUPPETEER    path of puppeteer-core     CHROME  path of Chrome
const path = require('path'), fs = require('fs');
const PUPPETEER = process.env.PUPPETEER ||
  '/home/abdul/node-v22.20.0-linux-x64/lib/node_modules/@mermaid-js/mermaid-cli/node_modules/puppeteer-core';
const puppeteer = require(PUPPETEER);
const URL0 = process.env.TURTLE_URL || 'http://127.0.0.1:8099/turtle/';
const OUT = (process.env.TURTLE_OUT || path.join(__dirname, 'out')) + '/';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const launch = () => puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
// a program as a share link: #p=<base64url of the JSON>
const link = o => '#p=' + Buffer.from(JSON.stringify(o)).toString('base64url');
module.exports = { puppeteer, URL0, OUT, sleep, launch, link };
