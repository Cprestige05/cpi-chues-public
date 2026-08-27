import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import routes from './routes/index.js';
import { errorMiddleware } from './middleware/index.js';
import logger from './utils/logger.js';
import fluentcrmRoutes from './routes/fluentcrm.js';
import statsRoutes from './routes/stats.js';
import sitemapRoutes from './routes/sitemap.js';

const app = express();

process.on('uncaughtException', (error) => {
	logger.error('Uncaught exception:', error);
});
  
process.on('unhandledRejection', (reason, promise) => {
	logger.error('Unhandled rejection at:', promise, 'reason:', reason);
});

process.on('SIGINT', async () => {
	logger.info('Interrupted');
	process.exit(0);
});

process.on('SIGTERM', async () => {
	logger.info('SIGTERM signal received');

	await new Promise(resolve => setTimeout(resolve, 3000));

	logger.info('Exiting');
	process.exit();
});

app.use(helmet());

// CORS : « * » combiné à credentials:true est interdit par la spec et dangereux.
// On construit une allowlist explicite depuis CORS_ORIGIN (séparé par des virgules),
// en ignorant tout « * ». À défaut, on retombe sur les domaines de production connus.
const allowedOrigins = (process.env.CORS_ORIGIN || '')
	.split(',').map((o) => o.trim()).filter((o) => o && o !== '*');
if (allowedOrigins.length === 0) {
	allowedOrigins.push('https://cpi-chues.com', 'https://cpi-immobilier.com');
}
app.use(cors({
	origin(origin, cb) {
		// Requêtes same-origin / server-to-server (sans en-tête Origin) autorisées.
		if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
		logger.warn(`[cors] Origine refusée : ${origin}`);
		return cb(new Error('Origine non autorisée par CORS'));
	},
	credentials: true,
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.use('/', sitemapRoutes);   // /sitemap.xml + /sitemap/purge
app.use('/', routes());
app.use('/fluentcrm', fluentcrmRoutes);
app.use('/api', statsRoutes);

app.use(errorMiddleware);

app.use((req, res) => {
	res.status(404).json({ error: 'Route not found' });
});

const port = process.env.PORT || 3001;

app.listen(port, () => {
	logger.info(`🚀 API Server running on http://localhost:${port}`);
});

export default app;
