import { Router } from 'express';
import healthCheck from './health-check.js';
import authRouter from './auth.js';
import emailRouter from './email.js';
import emailsRouter from './emails.js';
import notificationsRouter from './notifications.js';
import registrationsRouter from './registrations.js';
import ordersRouter from './orders.js';
import pushRouter from './push.js';
import documentsRouter from './documents.js';
import paymentsRouter from './payments.js';
import mediaRouter from './media.js';
import analyticsRouter from './analytics.js';

const router = Router();

export default () => {
    router.get('/health', healthCheck);
    router.use('/auth', authRouter);
    router.use('/', emailRouter);
    router.use('/emails', emailsRouter);
    router.use('/notifications', notificationsRouter);
    router.use('/registrations', registrationsRouter);
    router.use('/orders', ordersRouter);
    router.use('/push', pushRouter);
    router.use('/documents', documentsRouter);
    router.use('/payments', paymentsRouter);
    router.use('/media', mediaRouter);
    router.use('/analytics', analyticsRouter);

    return router;
};
