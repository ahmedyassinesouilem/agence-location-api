// Exécuté avant chaque fichier de test : on bascule sur la base de TEST, jamais sur la base de développement
import 'dotenv/config';

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) throw new Error('TEST_DATABASE_URL est manquant dans .env (base de test séparée)');
if (!/test/i.test(new URL(testUrl).pathname))
  throw new Error('TEST_DATABASE_URL doit pointer vers une base dont le nom contient "test"');

process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = 'test';