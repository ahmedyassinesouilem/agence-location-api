
import { json, ref } from './helpers.js';
import { schemas } from './schemas.js';
import { paths } from './paths.js';

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'LocaCar API',
    version: '1.0.0',
    description: [
      "API REST de gestion d'une agence de location de véhicules : authentification JWT, véhicules, clients, réservations et statistiques.",
      '',
      '**Rôles** : `ADMIN` (gestion globale), `EMPLOYEE` (gère un nombre défini de voitures, son quota `maxCars`), `CLIENT` (consulte les véhicules et réserve).',
      '',
      '**Authentification** : `POST /api/auth/login` renvoie un Access Token JWT (15 minutes) et dépose un cookie httpOnly `refreshToken`. ' +
        'Cliquer sur **Authorize** et coller le token. `POST /api/auth/refresh` renouvelle les deux.',
      '',
      '**Règle de chevauchement** : deux réservations `PENDING` ou `CONFIRMED` du même véhicule sont incompatibles si ' +
        '`début_nouvelle < fin_ancienne` ET `fin_nouvelle > début_ancienne` (intervalles semi-ouverts : le jour de fin d\'une location peut être le jour de début de la suivante). ' +
        'Une réservation incompatible renvoie `409 Conflict`.',
      '',
      '**Prix** : `nombre de jours × prix journalier`, avec `nombre de jours = ⌈(fin − début) / 24 h⌉` (minimum 1). Le jour de fin n\'est pas facturé.',
      '',
      '**Concurrence** : chaque création ou changement de statut verrouille la ligne du véhicule (`SELECT … FOR UPDATE`) dans une transaction Prisma `READ COMMITTED`.',
    ].join('\n'),
  },
  servers: [{ url: '/', description: 'Serveur courant' }],
  tags: [
    { name: 'Auth', description: 'Inscription, connexion et sessions' },
    { name: 'Vehicles', description: 'Véhicules (recherche, filtres, pagination)' },
    { name: 'Customers', description: 'Profils clients' },
    { name: 'Users', description: 'Employés et administrateurs (ADMIN uniquement)' },
    { name: 'Reservations', description: 'Réservations et règles métier' },
    { name: 'Statistics', description: 'Statistiques (ADMIN uniquement)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Access Token (15 min)' },
    },
    parameters: {
      Id: { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } },
      Page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
      Limit: { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
    },
    responses: {
      BadRequest: { description: '400 : données invalides', content: json(ref('Error')) },
      Unauthorized: { description: '401 : token absent, invalide ou expiré', content: json(ref('Error')) },
      Forbidden: { description: '403 : accès refusé pour ce rôle', content: json(ref('Error')) },
      NotFound: { description: '404 : ressource introuvable', content: json(ref('Error')) },
      Conflict: { description: '409 : conflit (valeur déjà utilisée, période réservée, état incompatible)', content: json(ref('Error')) },
      TooMany: { description: '429 : trop de tentatives (5 par 15 minutes)', content: json(ref('Error')) },
    },
    schemas,
  },
  paths,
};