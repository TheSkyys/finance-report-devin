import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { logger } from './utils/logger';

export default app;

if (process.env.VERCEL !== '1') {
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
  });
}
