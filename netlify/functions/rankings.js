// Netlify Serverless Function: /api/rankings
let memoryRankings = [
  { name: '鉛筆マスター', score: 24.50, title: '校長先生から表彰レベル', date: '2026/08/21' },
  { name: '居眠り王', score: 18.20, title: '無駄な集中力の神', date: '2026/08/21' },
  { name: '前席の刺客', score: 12.80, title: '先生がこっち見てる', date: '2026/08/21' },
  { name: 'たろう', score: 8.40, title: '前の席のやつにバレた', date: '2026/08/21' }
];

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    if (event.httpMethod === 'GET') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(memoryRankings)
      };
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      let name = (body.name || '').trim().substring(0, 8);
      const score = parseFloat(body.score);
      const title = (body.title || '').trim();

      if (!name) name = '名無し';
      if (isNaN(score) || score <= 0) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid score' }) };
      }

      const existingIndex = memoryRankings.findIndex(r => r.name === name);
      if (existingIndex !== -1) {
        if (score >= memoryRankings[existingIndex].score) {
          memoryRankings[existingIndex].score = score;
          if (title) memoryRankings[existingIndex].title = title;
          memoryRankings[existingIndex].date = new Date().toLocaleDateString('ja-JP');
        }
      } else {
        memoryRankings.push({
          name,
          score,
          title: title || '居眠り常習犯（秒殺）',
          date: new Date().toLocaleDateString('ja-JP')
        });
      }

      memoryRankings.sort((a, b) => b.score - a.score);
      if (memoryRankings.length > 50) memoryRankings = memoryRankings.slice(0, 50);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, rankings: memoryRankings })
      };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message, rankings: memoryRankings })
    };
  }
};
