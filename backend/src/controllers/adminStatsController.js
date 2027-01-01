// TUT-18
import { statistiques } from '../services/adminStatsService.js';

export const stats = (_req, res) => res.json(statistiques());
