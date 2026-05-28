const fs = require('fs');
const path = require('path');

const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
if (!fs.existsSync(distIndex)) {
  console.log('dist/index.html not found, skipping post-build');
  process.exit(0);
}

let html = fs.readFileSync(distIndex, 'utf8');

const iosMeta = `
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Sparrow">`;

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', iosMeta + '\n</head>');
}

// Ensure dark background on body
if (!html.includes('background-color: #111111')) {
  html = html.replace(
    'body {',
    'body { background-color: #111111 !important; color-scheme: dark; '
  );
}

fs.writeFileSync(distIndex, html);
console.log('Injected iOS meta tags and dark background');
