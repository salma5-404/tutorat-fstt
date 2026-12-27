import express from 'express';
import path from 'node:path';
import { api } from './routes/index.js';
import { gererErreurs } from './middlewares/erreurs.js';

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));
app.use('/api', api);

// Interface React compilée (npm run build)
const dist = path.resolve(import.meta.dirname, '../../frontend/dist');
app.use(express.static(dist));
app.get('/{*chemin}', (_req, res) => res.sendFile('index.html', { root: dist }));
app.use(gererErreurs);
