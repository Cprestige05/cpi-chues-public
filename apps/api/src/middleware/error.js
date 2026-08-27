import logger from '../utils/logger.js';
import { NodeEnv } from '../constants/common.js';

const errorMiddleware = (err, req, res, next) => {
	logger.error(err.message, err.stack);

	if (res.headersSent) {
		return next(err);
	}

	// Fail-safe : on n'expose les détails/stack QUE si NODE_ENV vaut explicitement
	// 'development'. En l'absence de NODE_ENV (prod), aucune stack n'est renvoyée au client.
	res.status(500).json({
		message: 'Something went wrong!',
		...(process.env.NODE_ENV === NodeEnv.Development && {
			error: {
				name: err.name,
				message: err.message,
				stack: err.stack,
			},
		}),
	});
};

export default errorMiddleware;
export { errorMiddleware };
