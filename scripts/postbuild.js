const fs = require('fs');
const path = require('path');

const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
if (!fs.existsSync(distIndex)) {
  console.log('dist/index.html not found, skipping post-build');
  process.exit(0);
}

let html = fs.readFileSync(distIndex, 'utf8');

const seoMeta = `
<meta property="og:title" content="Sparrow - Budgeting App">
<meta property="og:description" content="Track every naira. Create budget lists, set ceilings, and watch your spending in real time.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://sparrow.vercel.app">
<meta property="og:image" content="https://sparrow.vercel.app/assets/icon.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Sparrow - Budgeting App">
<meta name="twitter:description" content="Track every naira. Create budget lists, set ceilings, and watch your spending in real time.">
<meta name="twitter:image" content="https://sparrow.vercel.app/assets/icon.png">`;

const iosMeta = `
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Sparrow">`;

const manifestLink = `<link rel="manifest" href="/manifest.json">`;

if (!html.includes('og:title')) {
  html = html.replace('</head>', seoMeta + '\n</head>');
}

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', iosMeta + '\n</head>');
}

if (!html.includes('manifest.json')) {
  html = html.replace('</head>', manifestLink + '\n</head>');
}

if (!html.includes('background-color: #111111')) {
  html = html.replace(
    'body {',
    'body { background-color: #111111 !important; color-scheme: dark; '
  );
}

fs.writeFileSync(distIndex, html);
console.log('Injected SEO meta, iOS meta, manifest link, and dark background');
