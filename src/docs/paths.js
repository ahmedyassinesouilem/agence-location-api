import { json, ref, res, param, ok, body, secured, list, str, int, E400, E401, E403, E404, E409 } from './helpers.js';

export const paths = {
  '/health': {
    get: { tags: ['Auth'], summary: "Disponibilité de l'API", responses: { 200: ok('API disponible', { type: 'object', properties: { status: str('ok') } }) } },
  },

  // ───────────── Auth ─────────────
  '/api/auth/register': {
    post: {
      tags: ['Auth'], summary: "Inscription d'un nouveau client",
      description: 'Crée un compte avec le rôle CLIENT et son profil client. Le rôle ne peut pas être choisi.',
      requestBody: body('RegisterBody'),
      responses: { 201: ok('Compte créé', { type: 'object', properties: { user: ref('User') } }), 400: E400, 409: E409 },
    },
  },
  '/api/auth/login': {
    post: {
      tags: ['Auth'], summary: 'Connexion',
      description: 'Renvoie un Access Token (15 min) et dépose le cookie httpOnly `refreshToken`. Limité à 5 tentatives échouées par 15 minutes (429).',
      requestBody: body('LoginBody'),
      responses: {
        200: {
          description: 'Connecté',
          headers: { 'Set-Cookie': { description: 'refreshToken (httpOnly, SameSite=Strict)', schema: { type: 'string' } } },
          content: json({ type: 'object', properties: { accessToken: str('eyJhbGciOi…'), user: ref('User') } }),
        },
        400: E400, 401: E401, 429: res('TooMany'),
      },
    },
  },
  '/api/auth/refresh': {
    post: {
      tags: ['Auth'], summary: 'Renouvellement du token',
      description: 'Lit le cookie `refreshToken`, le révoque et en émet un nouveau (rotation), avec un nouvel Access Token.',
      responses: { 200: ok('Nouveau token', { type: 'object', properties: { accessToken: str('eyJhbGciOi…') } }), 401: E401 },
    },
  },
  '/api/auth/logout': {
    post: { tags: ['Auth'], summary: 'Déconnexion de la session courante', description: 'Révoque le refresh token du cookie et supprime le cookie.', responses: { 204: { description: 'Déconnecté, cookie supprimé' } } },
  },
  '/api/auth/logout-all': {
    post: { tags: ['Auth'], summary: 'Révocation de toutes les sessions', security: secured, responses: { 204: { description: 'Toutes les sessions sont révoquées' }, 401: E401 } },
  },
  '/api/auth/me': {
    get: { tags: ['Auth'], summary: "Utilisateur connecté", security: secured, responses: { 200: ok('Utilisateur', ref('User')), 401: E401 } },
  },
  '/api/auth/change-password': {
    patch: {
      tags: ['Auth'], summary: 'Changer son mot de passe', security: secured,
      description: 'Toutes les sessions sont révoquées : il faut se reconnecter.',
      requestBody: body('ChangePasswordBody'),
      responses: { 200: ok('Mot de passe modifié', { type: 'object', properties: { message: str('Mot de passe modifié, reconnectez-vous') } }), 400: E400, 401: E401 },
    },
  },

  // ───────────── Vehicles ─────────────
  '/api/vehicles': {
    get: {
      tags: ['Vehicles'], summary: 'Liste des véhicules (filtres, tri, pagination)', security: secured,
      description: 'Tous les utilisateurs connectés. Un CLIENT ne voit que les véhicules `AVAILABLE`, sans l\'employé responsable.',
      parameters: [
        param('Page'), param('Limit'),
        { name: 'brand', in: 'query', description: 'Recherche par marque', schema: { type: 'string', example: 'Toyota' } },
        { name: 'category', in: 'query', schema: { type: 'string', enum: ['ECONOMY', 'COMPACT', 'SUV', 'LUXURY'] } },
        { name: 'maxPrice', in: 'query', description: 'Prix journalier maximal', schema: { type: 'number', example: 100 } },
        { name: 'status', in: 'query', description: 'Personnel uniquement', schema: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE'] } },
        { name: 'mine', in: 'query', description: 'EMPLOYEE : seulement les véhicules dont il est responsable', schema: { type: 'boolean' } },
        { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['pricePerDay', 'year', 'brand', 'createdAt'], default: 'createdAt' } },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
      ],
      responses: { 200: ok('Page de véhicules', list('Vehicle')), 400: E400, 401: E401 },
    },
    post: {
      tags: ['Vehicles'], summary: 'Ajouter un véhicule (ADMIN)', security: secured,
      description: 'Avec `managerId`, le quota `maxCars` de l\'employé est vérifié (transaction + verrou).',
      requestBody: body('VehicleCreate'),
      responses: { 201: ok('Véhicule créé', ref('Vehicle')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 },
    },
  },
  '/api/vehicles/{id}': {
    parameters: [param('Id')],
    get: { tags: ['Vehicles'], summary: "Détail d'un véhicule", security: secured, responses: { 200: ok('Véhicule', ref('Vehicle')), 401: E401, 404: E404 } },
    put: {
      tags: ['Vehicles'], summary: "Remplacer un véhicule (ADMIN, ou EMPLOYEE responsable)", security: secured,
      requestBody: body('VehicleReplace'),
      responses: { 200: ok('Véhicule remplacé', ref('Vehicle')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 },
    },
    patch: {
      tags: ['Vehicles'], summary: 'Modifier partiellement un véhicule (ADMIN, ou EMPLOYEE responsable)', security: secured,
      requestBody: body('VehiclePatch'),
      responses: { 200: ok('Véhicule modifié', ref('Vehicle')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 },
    },
    delete: {
      tags: ['Vehicles'], summary: 'Supprimer un véhicule (ADMIN)', security: secured,
      description: 'Refusé (409) si une réservation est active ou si le véhicule a un historique de locations.',
      responses: { 200: ok('Supprimé', { type: 'object', properties: { message: str('Voiture supprimée') } }), 401: E401, 403: E403, 404: E404, 409: E409 },
    },
  },
  '/api/vehicles/{id}/assign': {
    parameters: [param('Id')],
    patch: {
      tags: ['Vehicles'], summary: 'Assigner un véhicule à un employé (ADMIN)', security: secured,
      description: "Vérifie le quota `maxCars` de l'employé. `employeeId: null` désassigne.",
      requestBody: body('AssignBody'),
      responses: { 200: ok('Véhicule assigné', ref('Vehicle')), 400: E400, 401: E401, 403: E403, 404: E404 },
    },
  },

  // ───────────── Customers ─────────────
  '/api/customers': {
    get: {
      tags: ['Customers'], summary: 'Liste des clients (ADMIN, EMPLOYEE)', security: secured,
      description: 'Un EMPLOYEE ne voit que les clients ayant une réservation sur l\'une de ses voitures.',
      parameters: [param('Page'), param('Limit'), { name: 'search', in: 'query', description: 'Prénom, nom ou e-mail', schema: { type: 'string' } }],
      responses: { 200: ok('Page de clients', list('Customer')), 401: E401, 403: E403 },
    },
    post: {
      tags: ['Customers'], summary: 'Créer un compte client (ADMIN)', security: secured,
      requestBody: body('CustomerCreate'),
      responses: { 201: ok('Compte créé', ref('User')), 400: E400, 401: E401, 403: E403, 409: E409 },
    },
  },
  '/api/customers/{id}': {
    parameters: [param('Id')],
    get: { tags: ['Customers'], summary: "Détail d'un client", description: 'Un CLIENT ne peut consulter que son propre profil (403 sinon).', security: secured, responses: { 200: ok('Client', ref('Customer')), 401: E401, 403: E403, 404: E404 } },
    put: { tags: ['Customers'], summary: 'Remplacer les informations (ADMIN, ou le client lui-même)', security: secured, requestBody: body('CustomerReplace'), responses: { 200: ok('Client modifié', ref('Customer')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 } },
    patch: { tags: ['Customers'], summary: 'Modifier partiellement (ADMIN, ou le client lui-même)', security: secured, requestBody: body('CustomerPatch'), responses: { 200: ok('Client modifié', ref('Customer')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 } },
    delete: {
      tags: ['Customers'], summary: 'Supprimer un client (ADMIN)', security: secured,
      description: 'Refusé (409) si le client a une réservation active ou un historique de locations.',
      responses: { 200: ok('Supprimé', { type: 'object', properties: { message: str('Client supprimé') } }), 401: E401, 403: E403, 404: E404, 409: E409 },
    },
  },

  // ───────────── Users (employés) ─────────────
  '/api/users': {
    get: {
      tags: ['Users'], summary: 'Liste des utilisateurs (ADMIN)', security: secured,
      parameters: [{ name: 'role', in: 'query', schema: { type: 'string', enum: ['ADMIN', 'EMPLOYEE', 'CLIENT'] } }],
      responses: { 200: ok('Utilisateurs', { type: 'array', items: ref('User') }), 401: E401, 403: E403 },
    },
    post: { tags: ['Users'], summary: 'Créer un employé ou un admin (ADMIN)', security: secured, requestBody: body('UserCreate'), responses: { 201: ok('Créé', ref('User')), 400: E400, 401: E401, 403: E403, 409: E409 } },
  },
  '/api/users/{id}': {
    parameters: [param('Id')],
    get: { tags: ['Users'], summary: "Détail d'un utilisateur (ADMIN)", security: secured, responses: { 200: ok('Utilisateur', ref('User')), 401: E401, 403: E403, 404: E404 } },
    patch: {
      tags: ['Users'], summary: "Modifier un employé : nom, e-mail, rôle, quota (ADMIN)", security: secured,
      description: 'Refusé si le nouveau quota est inférieur au nombre de voitures déjà gérées. Les clients se modifient via /api/customers.',
      requestBody: body('UserPatch'),
      responses: { 200: ok('Modifié', ref('User')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 },
    },
    delete: { tags: ['Users'], summary: 'Supprimer un utilisateur (ADMIN)', security: secured, responses: { 200: ok('Supprimé', { type: 'object', properties: { message: str('Utilisateur supprimé') } }), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 } },
  },

  // ───────────── Reservations ─────────────
  '/api/reservations': {
    get: {
      tags: ['Reservations'], summary: 'Liste des réservations autorisées', security: secured,
      description: "CLIENT : les siennes. EMPLOYEE : celles de ses voitures. ADMIN : toutes.",
      parameters: [
        param('Page'), param('Limit'),
        { name: 'customerId', in: 'query', description: "Filtrer par client (403 pour un CLIENT qui vise un autre client)", schema: { type: 'integer', example: 3 } },
        { name: 'vehicleId', in: 'query', description: 'Filtrer par véhicule', schema: { type: 'integer', example: 2 } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'] } },
      ],
      responses: { 200: ok('Page de réservations', list('Reservation')), 400: E400, 401: E401, 403: E403 },
    },
    post: {
      tags: ['Reservations'], summary: 'Créer une réservation', security: secured,
      description: [
        'Vérifie : client et véhicule existants, date de début antérieure à la date de fin, véhicule disponible, aucune réservation active qui chevauche la période.',
        'Calcule le prix total et enregistre la réservation avec le statut `PENDING`.',
        'Le client est celui du compte connecté : le `customerId` envoyé n\'est jamais cru.',
        'Réservé à CLIENT, ADMIN, EMPLOYEE (sur ses voitures, avec `customerId`).',
      ].join(' '),
      requestBody: body('ReservationCreate'),
      responses: { 201: ok('Réservation créée (PENDING)', ref('Reservation')), 400: E400, 401: E401, 403: E403, 404: E404, 409: E409 },
    },
  },
  '/api/reservations/recent': {
    get: {
      tags: ['Reservations'], summary: 'Réservations récentes', security: secured,
      description: 'Triées par date de création décroissante, dans le périmètre de l\'utilisateur.',
      parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 5 } }],
      responses: { 200: ok('Dernières réservations', { type: 'array', items: ref('Reservation') }), 400: E400, 401: E401 },
    },
  },
  '/api/reservations/{id}': {
    parameters: [param('Id')],
    get: { tags: ['Reservations'], summary: "Détail d'une réservation", security: secured, description: 'Hors périmètre : 404.', responses: { 200: ok('Réservation', ref('Reservation')), 401: E401, 404: E404 } },
  },
  '/api/reservations/{id}/cancel': {
    parameters: [param('Id')],
    patch: {
      tags: ['Reservations'], summary: 'Annuler une réservation', security: secured,
      description: 'Statut `PENDING` ou `CONFIRMED` → `CANCELLED`. Un CLIENT ne peut plus annuler une location commencée. La période est libérée.',
      responses: { 200: ok('Annulée', ref('Reservation')), 401: E401, 404: E404, 409: E409 },
    },
  },
  '/api/reservations/{id}/confirm': {
    parameters: [param('Id')],
    patch: {
      tags: ['Reservations'], summary: 'Confirmer une réservation (ADMIN, EMPLOYEE responsable)', security: secured,
      description: 'Statut `PENDING` requis ; la disponibilité du véhicule est revérifiée dans une transaction.',
      responses: { 200: ok('Confirmée', ref('Reservation')), 401: E401, 403: E403, 404: E404, 409: E409 },
    },
  },
  '/api/reservations/{id}/complete': {
    parameters: [param('Id')],
    patch: {
      tags: ['Reservations'], summary: 'Terminer une réservation (ADMIN, EMPLOYEE responsable)', security: secured,
      description: 'Statut `CONFIRMED` requis.',
      responses: { 200: ok('Terminée', ref('Reservation')), 401: E401, 403: E403, 404: E404, 409: E409 },
    },
  },

  // ───────────── Statistics ─────────────
  '/api/statistics/general': {
    get: { tags: ['Statistics'], summary: 'Statistiques générales (ADMIN)', security: secured, responses: { 200: ok('Statistiques', ref('GeneralStats')), 401: E401, 403: E403 } },
  },
  '/api/statistics/reservations': {
    get: {
      tags: ['Statistics'], summary: "Statistiques des réservations d'une année (ADMIN)", security: secured,
      parameters: [{ name: 'year', in: 'query', schema: { type: 'integer', example: 2027 }, description: "Année de la date de début (défaut : année courante)" }],
      responses: { 200: ok('Statistiques', ref('ReservationStats')), 400: E400, 401: E401, 403: E403 },
    },
  },
};