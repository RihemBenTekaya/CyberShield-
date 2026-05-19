const { createRxDatabase, addRxPlugin } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');
const { RxDBQueryBuilderPlugin } = require('rxdb/plugins/query-builder');

addRxPlugin(RxDBQueryBuilderPlugin);

const reportSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id:          { type: 'string', maxLength: 100 },
    period:      { type: 'string' },
    date:        { type: 'string' },
    total:       { type: 'number', default: 0 },
    brute_force: { type: 'number', default: 0 },
    suspicious:  { type: 'number', default: 0 },
    phishing:    { type: 'number', default: 0 },
    privilege:   { type: 'number', default: 0 },
    high:        { type: 'number', default: 0 },
    medium:      { type: 'number', default: 0 },
    low:         { type: 'number', default: 0 },
    top_ips:     { type: 'string', default: '{}' },
    updated_at:  { type: 'string' }
  },
  required: ['id', 'period', 'date']
};

const timelineSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id:        { type: 'string', maxLength: 100 },
    timestamp: { type: 'string' },
    type:      { type: 'string' },
    severity:  { type: 'string' }
  },
  required: ['id', 'timestamp', 'type']
};

let dbInstance = null;

async function getDatabase() {
  if (dbInstance) return dbInstance;

  dbInstance = await createRxDatabase({
    name: 'reportdb',
    storage: getRxStorageMemory(),
    ignoreDuplicate: true
  });

  await dbInstance.addCollections({
    reports:  { schema: reportSchema },
    timeline: { schema: timelineSchema }
  });

  console.log('[RxDB] Report database initialized');
  return dbInstance;
}

module.exports = { getDatabase };
