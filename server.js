const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const PUBLIC_DIR = __dirname;
const RANKINGS_FILE = path.join(__dirname, 'rankings.json');

// 初期ダミーランキング（データがない場合）
const INITIAL_RANKINGS = [
  { name: "鉛筆マスター", score: 24.50, title: "校長先生から表彰レベル", date: "2026/08/21" },
  { name: "居眠り王", score: 18.20, title: "無駄な集中力の神", date: "2026/08/21" },
  { name: "前席の刺客", score: 12.80, title: "先生がこっち見てる", date: "2026/08/21" },
  { name: "たろう", score: 8.40, title: "前の席のやつにバレた", date: "2026/08/21" },
  { name: "名無し", score: 4.20, title: "授業聞いてない人", date: "2026/08/21" }
];

function getRankings() {
  try {
    if (fs.existsSync(RANKINGS_FILE)) {
      const data = fs.readFileSync(RANKINGS_FILE, 'utf8');
      const list = JSON.parse(data);
      if (Array.isArray(list)) return list;
    }
  } catch (e) {
    console.error('Failed to read rankings.json:', e);
  }
  saveRankings(INITIAL_RANKINGS);
  return INITIAL_RANKINGS;
}

function saveRankings(list) {
  try {
    fs.writeFileSync(RANKINGS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save rankings.json:', e);
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  let reqUrl = req.url.split('?')[0];

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // GET /api/rankings
  if (req.method === 'GET' && reqUrl === '/api/rankings') {
    const list = getRankings();
    list.sort((a, b) => b.score - a.score);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(list.slice(0, 50)));
    return;
  }

  // POST /api/rankings
  if (req.method === 'POST' && reqUrl === '/api/rankings') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 10240) {
        res.writeHead(413, { 'Content-Type': 'text/plain' });
        res.end('Payload Too Large');
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        let name = String(payload.name || '名無し').trim().substring(0, 8);
        if (!name) name = '名無し';

        const score = parseFloat(payload.score);
        if (isNaN(score) || score <= 0 || score > 9999) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid score' }));
          return;
        }

        const title = String(payload.title || '居眠り常習犯').substring(0, 40);
        const roundedScore = Math.round(score * 100) / 100;
        const now = new Date();
        const dateStr = `${now.getFullYear()}/${(now.getMonth()+1).toString().padStart(2, '0')}/${now.getDate().toString().padStart(2, '0')}`;

        const list = getRankings();

        // 同一ニックネームの検索（自己ベスト & 称号更新）
        const existingIdx = list.findIndex(r => r.name === name);
        if (existingIdx !== -1) {
          // 既存記録以上のスコアの場合、スコアと称号を確実に最新化！
          if (roundedScore >= list[existingIdx].score) {
            list[existingIdx].score = roundedScore;
            list[existingIdx].title = title;
            list[existingIdx].date = dateStr;
          }
        } else {
          // 新規登録
          list.push({
            name,
            score: roundedScore,
            title,
            date: dateStr
          });
        }

        // スコア降順ソート
        list.sort((a, b) => b.score - a.score);
        saveRankings(list);

        const rank = list.findIndex(r => r.name === name) + 1;

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          success: true,
          rank,
          rankings: list.slice(0, 50)
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  // 静的ファイル配信
  if (reqUrl === '/') reqUrl = '/index.html';
  const filePath = path.join(PUBLIC_DIR, reqUrl);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Pencil Balance Game server running at http://localhost:${PORT}`);
});
