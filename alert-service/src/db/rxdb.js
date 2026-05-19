const { createRxDatabase, addRxPlugin } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');
const { RxDBDevModePlugin } = require('rxdb/plugins/dev-mode');
const { RxDBQueryBuilderPlugin } = require('rxdb/plugins/query-builder');
const fs = require('fs');
const path = require('path');

addRxPlugin(RxDBQueryBuilderPlugin);

const alertSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id:          { type: 'string', maxLength: 64 },
    incident_id: { type: 'string' },
    severity:    { type: 'string', enum: ['low', 'medium', 'high'], maxLength: 32 },
    type:        { type: 'string' },
    title:       { type: 'string' },
    message:     { type: 'string' },
    status:      { type: 'string', enum: ['open', 'acknowledged', 'resolved'], default: 'open', maxLength: 32 },
    created_at:  { type: 'string', maxLength: 64 }
  },
  required: ['id', 'incident_id', 'severity', 'type', 'title', 'message', 'status', 'created_at'],
  indexes: ['severity', 'status', 'created_at']
};

let dbInstance = null;

async function getDatabase() {
  if (dbInstance) return dbInstance;

  dbInstance = await createRxDatabase({
    name: 'alertdb',
    storage: getRxStorageMemory(),
    ignoreDuplicate: true
  });

  await dbInstance.addCollections({ alerts: { schema: alertSchema } });
  console.log('[RxDB] Alert database initialized');
  return dbInstance;
}

module.exports = { getDatabase };
