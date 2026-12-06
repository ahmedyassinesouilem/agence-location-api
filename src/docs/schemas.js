import { ref, str, int, dateTime } from './helpers.js';

export const schemas = {
  Error: {
    type: 'object',
    properties: {
      status: str('error'),
      message: str('Données invalides'),
      details: {
        type: 'array',
        items: { type: 'object', properties: { field: str('pricePerDay'), message: str('Le prix doit être strictement positif') } },
      },
    },
  },
  Pagination: {
    type: 'object',
    properties: { page: int(1), limit: int(10), total: int(42), totalPages: int(5) },
  },
  Customer: {
    type: 'object',
    properties: {
      id: int(1), firstName: str('Yassine'), lastName: str('Client'),
      phone: { ...str('+216 20 000 000'), nullable: true },
      driverLicense: { ...str('TN-DEMO-0001'), nullable: true },
      userId: int(4),
      user: { type: 'object', properties: { id: int(4), email: str('client@locacar.tn') } },
      createdAt: dateTime,
    },
  },
  User: {
    type: 'object',
    properties: {
      id: int(1), name: str('Admin'), email: str('admin@agence.tn'),
      role: { type: 'string', enum: ['ADMIN', 'EMPLOYEE', 'CLIENT'] },
      maxCars: { ...int(3), description: "Quota de voitures gérées (employés)" },
      createdAt: dateTime,
      customer: { ...ref('Customer'), nullable: true },
    },
  },
  Vehicle: {
    type: 'object',
    properties: {
      id: int(1), brand: str('Kia'), model: str('Picanto'), plate: str('100 TUN 1001'),
      category: { type: 'string', enum: ['ECONOMY', 'COMPACT', 'SUV', 'LUXURY'] },
      year: int(2023), pricePerDay: { ...str('60'), description: 'Prix journalier (décimal)' },
      status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE'] },
      managerId: { type: 'integer', nullable: true },
      manager: {
        nullable: true, type: 'object',
        description: 'Employé responsable (visible du personnel uniquement)',
        properties: { id: int(2), name: str('Sami Ben Ali'), email: str('sami@locacar.tn') },
      },
    },
  },
  Reservation: {
    type: 'object',
    properties: {
      id: int(3), startDate: dateTime, endDate: dateTime,
      totalPrice: str('300'),
      status: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'] },
      createdAt: dateTime, customerId: int(1), carId: int(1),
      car: { type: 'object', properties: { id: int(1), brand: str('Kia'), model: str('Picanto'), plate: str('100 TUN 1001'), category: str('ECONOMY'), pricePerDay: str('60'), status: str('AVAILABLE'), managerId: int(2) } },
      customer: { type: 'object', properties: { id: int(1), firstName: str('Yassine'), lastName: str('Client'), user: { type: 'object', properties: { email: str('client@locacar.tn') } } } },
    },
  },
  RegisterBody: {
    type: 'object', required: ['firstName', 'lastName', 'email', 'password'],
    description: 'Le rôle est toujours CLIENT : un champ "role" est ignoré.',
    properties: {
      firstName: str('Sara'), lastName: str('Test'), email: str('sara@test.tn', { format: 'email' }),
      password: str('Password123!', { minLength: 8, maxLength: 72 }),
      phone: str('+216 20 000 000'), driverLicense: str('TN-123456'),
    },
  },
  LoginBody: {
    type: 'object', required: ['email', 'password'],
    properties: { email: str('admin@agence.tn', { format: 'email' }), password: str('Admin123!') },
  },
  ChangePasswordBody: {
    type: 'object', required: ['currentPassword', 'newPassword'],
    properties: { currentPassword: str('Password123!'), newPassword: str('NouveauMdp456!', { minLength: 8, maxLength: 72 }) },
  },
  VehicleCreate: {
    type: 'object', required: ['brand', 'model', 'plate', 'year', 'pricePerDay'],
    properties: {
      brand: str('Fiat'), model: str('500'), plate: str('200 TUN 1'),
      category: { type: 'string', enum: ['ECONOMY', 'COMPACT', 'SUV', 'LUXURY'], default: 'ECONOMY' },
      year: int(2022), pricePerDay: { type: 'number', exclusiveMinimum: true, minimum: 0, example: 65 },
      status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE'], default: 'AVAILABLE' },
      managerId: { type: 'integer', nullable: true, description: "Employé responsable (son quota maxCars est vérifié)" },
    },
  },
  VehicleReplace: {
    type: 'object', required: ['brand', 'model', 'plate', 'category', 'year', 'pricePerDay', 'status'],
    properties: {
      brand: str('Fiat'), model: str('500'), plate: str('200 TUN 1'),
      category: { type: 'string', enum: ['ECONOMY', 'COMPACT', 'SUV', 'LUXURY'] },
      year: int(2022), pricePerDay: { type: 'number', example: 65 },
      status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE'] },
    },
  },
  VehiclePatch: {
    type: 'object', minProperties: 1,
    description: 'Au moins un champ',
    properties: {
      brand: str('Fiat'), model: str('500'), plate: str('200 TUN 1'),
      category: { type: 'string', enum: ['ECONOMY', 'COMPACT', 'SUV', 'LUXURY'] },
      year: int(2022), pricePerDay: { type: 'number', example: 70 },
      status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE'] },
    },
  },
  AssignBody: {
    type: 'object', required: ['employeeId'],
    properties: { employeeId: { type: 'integer', nullable: true, example: 2, description: 'null = désassigner' } },
  },
  CustomerCreate: {
    type: 'object', required: ['firstName', 'lastName', 'email', 'password'],
    properties: {
      firstName: str('Sara'), lastName: str('Test'), email: str('sara@test.tn', { format: 'email' }),
      password: str('Password123!'), phone: str('+216 20 000 000'), driverLicense: str('TN-123456'),
    },
  },
  CustomerReplace: {
    type: 'object', required: ['firstName', 'lastName', 'email'],
    description: 'phone et driverLicense absents = vidés. Aucun champ inconnu (ex. role) n\'est accepté.',
    properties: {
      firstName: str('Sara'), lastName: str('Test'), email: str('sara@test.tn', { format: 'email' }),
      phone: { type: 'string', nullable: true }, driverLicense: { type: 'string', nullable: true },
    },
  },
  CustomerPatch: {
    type: 'object', minProperties: 1,
    description: 'Au moins un champ. Aucun champ inconnu (ex. role) n\'est accepté.',
    properties: {
      firstName: str('Sara'), lastName: str('Test'), email: str('sara@test.tn', { format: 'email' }),
      phone: { type: 'string', nullable: true }, driverLicense: { type: 'string', nullable: true },
    },
  },
  UserCreate: {
    type: 'object', required: ['name', 'email', 'password'],
    properties: {
      name: str('Leila Trabelsi'), email: str('leila@locacar.tn', { format: 'email' }),
      password: str('Password123!'),
      role: { type: 'string', enum: ['ADMIN', 'EMPLOYEE'], default: 'EMPLOYEE' },
      maxCars: { type: 'integer', minimum: 0, default: 0 },
    },
  },
  UserPatch: {
    type: 'object', minProperties: 1,
    properties: {
      name: str('Leila Trabelsi'), email: str('leila@locacar.tn', { format: 'email' }),
      role: { type: 'string', enum: ['ADMIN', 'EMPLOYEE'] },
      maxCars: { type: 'integer', minimum: 0, example: 4 },
    },
  },
  ReservationCreate: {
    type: 'object', required: ['vehicleId', 'startDate', 'endDate'],
    properties: {
      vehicleId: int(1),
      customerId: { type: 'integer', example: 1, description: "Réservé au personnel. Pour un client, il doit correspondre à son propre profil (sinon 403)." },
      startDate: str('2027-01-10', { format: 'date' }),
      endDate: str('2027-01-15', { format: 'date', description: 'Doit être postérieure à startDate' }),
    },
  },
  GeneralStats: {
    type: 'object',
    properties: {
      totalVehicles: int(7), availableVehicles: { ...int(6), description: 'Statut AVAILABLE et sans location active à cet instant' },
      totalCustomers: int(2), totalReservations: int(4), ongoingReservations: { ...int(0), description: 'CONFIRMED dont la période inclut maintenant' },
    },
  },
  ReservationStats: {
    type: 'object',
    properties: {
      year: int(2027), totalReservations: int(4),
      revenue: { type: 'number', example: 300, description: 'Somme des réservations COMPLETED' },
      averageDurationDays: { type: 'number', nullable: true, example: 4.5 },
      mostBookedVehicle: {
        nullable: true, type: 'object',
        properties: { id: int(1), brand: str('Kia'), model: str('Picanto'), plate: str('100 TUN 1001'), reservations: int(3) },
      },
      byStatus: { type: 'object', additionalProperties: { type: 'integer' }, example: { PENDING: 1, CANCELLED: 1 } },
    },
  },
};