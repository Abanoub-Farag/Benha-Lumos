import app from './src/app.js';
import config from './src/config/env.js';

const PORT = config.port || 5000;

app.listen(PORT, () => {
  console.log('================================');
  console.log('[SERVER STARTED]');
  console.log('Port:', PORT);
  console.log('File:', import.meta.url);
  console.log('================================');
});