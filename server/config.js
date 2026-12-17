const missing = [];

const mongodbUri = process.env.MONGODB_URI?.trim();
if (!mongodbUri) {
  missing.push('MONGODB_URI');
}

if (missing.length > 0) {
  console.error(
    `Missing required environment variable(s): ${missing.join(', ')}`
  );
  process.exit(1);
}

const rawPort = process.env.PORT ?? '3000';
const port = Number(rawPort);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid PORT value: "${rawPort}". Must be an integer 1-65535.`);
  process.exit(1);
}

const nodeEnv = (process.env.NODE_ENV || 'development').trim();

export const config = Object.freeze({
  mongodbUri,
  port,
  nodeEnv,
});
