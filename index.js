
const express = require('express');
const fs = require('fs').promises; 
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;


function simulateApiCallback(id, name, cb, fail = false) {
  setTimeout(() => {
    if (fail) return cb(new Error('Forced failure for callback example'));
    if (!name) return cb(new Error('Name is required'));
    cb(null, { id, name });
  }, 1000);
}


function simulateApiPromise(id, name, fail = false) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (fail) return reject(new Error('Forced failure for promise example'));
      if (!name) return reject(new Error('Name is required'));
      resolve({ id, name });
    }, 1000);
  });
}


async function simulateApiAsync(id, name, fail = false) {
  return simulateApiPromise(id, name, fail);
}


function simulateDelay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}


app.get('/', (req, res) => {
  res.type('text/plain').send(
    [
      'Express demo is running.',
      'Try:',
      '  /callback?id=1&name=Ilia',
      '  /promise?id=2&name=Ilia',
      '  /async?id=3&name=Ilia',
      '  /file                (reads ./data.json)',
      '  /chain               (login -> fetch -> render)'
    ].join('\n')
  );
});


app.get('/callback', (req, res) => {
  const id = Number(req.query.id ?? 1);
  const name = req.query.name ?? 'YourName';
  const fail = String(req.query.fail || '') === 'true';

  simulateApiCallback(
    id,
    name,
    (err, data) => {
      if (err) {
        return res.status(500).json({ endpoint: '/callback', error: err.message });
      }
      res.json({ endpoint: '/callback', data });
    },
    fail
  );
});


app.get('/promise', (req, res) => {
  const id = Number(req.query.id ?? 2);
  const name = req.query.name ?? 'YourName';
  const fail = String(req.query.fail || '') === 'true';

  simulateApiPromise(id, name, fail)
    .then((data) => res.json({ endpoint: '/promise', data }))
    .catch((err) =>
      res.status(500).json({ endpoint: '/promise', error: err.message })
    );
});


app.get('/async', async (req, res) => {
  const id = Number(req.query.id ?? 3);
  const name = req.query.name ?? 'YourName';
  const fail = String(req.query.fail || '') === 'true';

  try {
    const data = await simulateApiAsync(id, name, fail);
    res.json({ endpoint: '/async', data });
  } catch (err) {
    res.status(500).json({ endpoint: '/async', error: err.message });
  }
});


app.get('/file', async (req, res) => {
  const filePath = path.resolve(process.cwd(), req.query.path || 'data.json');
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    try {
      const json = JSON.parse(raw);
      res.json({ endpoint: '/file', path: filePath, data: json });
    } catch {
      res.type('text/plain').send(raw);
    }
  } catch (err) {
    const code = err.code === 'ENOENT' ? 404 : 500;
    res.status(code).json({ endpoint: '/file', error: err.message, path: filePath });
  }
});


app.get('/chain', async (req, res) => {
  const failStep = (req.query.fail || '').toLowerCase();
  const steps = [];

  try {
    await simulateDelay(300);
    if (failStep === 'login') throw new Error('Login failed');
    steps.push('Login complete');

    await simulateDelay(300);
    if (failStep === 'fetch') throw new Error('Fetch failed');
    steps.push('Fetched user data');

    await simulateDelay(300);
    if (failStep === 'render') throw new Error('Render failed');
    steps.push('Rendered UI');

    res.json({ steps });
  } catch (err) {
    res.status(500).json({ error: err.message, stepsSoFar: steps });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
