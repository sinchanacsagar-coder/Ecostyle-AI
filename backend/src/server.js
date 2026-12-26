import { createApp } from './app.js';
import { assertProductionSecrets, env } from './config/env.js';
import { testDbConnection } from './config/db.js';
import { getTryonStatus } from './services/tryonService.js';
import { getAssistantStatus } from './services/assistantService.js';

assertProductionSecrets();

const app = createApp();

app.listen(env.port, async () => {
  console.log(`\nEcoStyle AI Backend running at http://localhost:${env.port}`);
  console.log(`- CORS allowed origin: ${env.frontendUrl}`);
  console.log(`- Assistant mode: ${getAssistantStatus().label}`);
  console.log(`- Virtual Try-On configured: ${getTryonStatus().configured} (${getTryonStatus().provider})`);

  const db = await testDbConnection();
  if (db.ok) {
    console.log(`- MySQL connected: ${env.db.database}@${env.db.host}:${env.db.port}`);
  } else {
    console.warn(`- MySQL NOT connected yet: ${db.error}`);
    console.warn(`  Start MySQL, configure backend/.env, then run: npm run db:init && npm run db:seed`);
  }
  console.log('');
});
