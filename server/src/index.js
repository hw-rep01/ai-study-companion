import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { router } from './routes.js';

const app = express();
app.use(express.json({ limit: '25mb' }));
app.use('/api', router);

// في الإنتاج: خدمة الواجهة المبنية من مجلد client/dist
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error('SERVER ERROR:', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.expose ? err.message : 'حدث خطأ غير متوقع في الخادم. حاول مرة أخرى.',
  });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on http://localhost:${port}`));