import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import carRoutes from './routes/car.routes.js';
import rentalRoutes from './routes/rental.routes.js';
import customerRoutes from './routes/customer.routes.js';
import statisticsRoutes from './routes/statistics.routes.js';
import swaggerUi from 'swagger-ui-express';
import { openapi } from './docs/openapi.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/reservations', rentalRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vehicles', carRoutes);   
app.use('/api/cars', carRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'LocaCar API' }));


app.use(notFound);
app.use(errorHandler);

export default app;