const https = require('https');
https.get('https://www.secretlevel.co/brand', (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    const navMatch = data.match(/<nav[^>]*>[\s\S]*?<\/nav>/i);
    if (navMatch) console.log("NAV HTML:", navMatch[0]);
    const styleMatch = data.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
    if (styleMatch) console.log("STYLES:", styleMatch.map(s => s.substring(0, 500)).join('\n'));
    const linkMatch = data.match(/<link[^>]*rel="stylesheet"[^>]*>/gi);
    if (linkMatch) console.log("LINKS:", linkMatch.join('\n'));
  });
});
