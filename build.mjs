#!/usr/bin/env node
/**
 * Zero-dependency production bundler for QQCorporation static site.
 * Run `node build.mjs` after editing source files in css/ or js/.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const cssFiles = [
  'css/fonts.css',
  'css/tokens.css',
  'css/base.css',
  'css/sections.css',
  'css/overlays.css'
];

const jsFiles = [
  'js/i18n-dict.js',
  'js/text-kinetic.js',
  'js/i18n.js',
  'js/theme.js',
  'js/liquid-qq.js',
  'js/cursor.js',
  'js/door-easter-egg.js',
  'js/power-features.js',
  'js/hero-motion.js',
  'js/preloader.js',
  'js/scroll-choreography.js',
  'js/main.js'
];

function minifyCss(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJsSafe(src) {
  // Safe comment-stripping and blank-line compaction without mangling regexes/strings
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'))
    .join('\n');
}

const rawCss = cssFiles.map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const minCss = minifyCss(rawCss);
fs.writeFileSync(path.join(root, 'css/app.min.css'), minCss, 'utf8');

const rawJs = jsFiles.map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n');
const minJs = minifyJsSafe(rawJs);
fs.writeFileSync(path.join(root, 'js/app.min.js'), minJs, 'utf8');

console.log(
  `Built css/app.min.css (${(rawCss.length / 1024).toFixed(1)} KB -> ${(minCss.length / 1024).toFixed(1)} KB)`
);
console.log(
  `Built js/app.min.js   (${(rawJs.length / 1024).toFixed(1)} KB -> ${(minJs.length / 1024).toFixed(1)} KB)`
);
