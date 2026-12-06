import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminEmail || !adminPassword) {
  throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans .env');
}

const hash = (p) => argon2.hash(p, { type: argon2.argon2id });

await prisma.agency.upsert({
  where: { id: 1 },
  update: {},
  create: {
    id: 1,
    name: 'LocaCar',
    address: 'cite nouvelle',
    city: 'Sousse-kala kebira',
    phone: '+216 71 000 000',
    email: 'contact@locacar.tn',
  },
});

await prisma.user.upsert({
  where: { email: adminEmail },
  update: {},
  create: { name: 'Admin', email: adminEmail, password: await hash(adminPassword), role: 'ADMIN' },
});

if (process.env.NODE_ENV !== 'production') {
  const demoPassword = await hash('Password123!');

  const sami = await prisma.user.upsert({
    where: { email: 'sami@locacar.tn' },
    update: {},
    create: { name: 'Sami Ben Ali', email: 'sami@locacar.tn', password: demoPassword, role: 'EMPLOYEE', maxCars: 3 },
  });
  const leila = await prisma.user.upsert({
    where: { email: 'leila@locacar.tn' },
    update: {},
    create: { name: 'Leila Trabelsi', email: 'leila@locacar.tn', password: demoPassword, role: 'EMPLOYEE', maxCars: 2 },
  });

  const cars = [
    { brand: 'Kia',     model: 'Picanto',  plate: '100 TUN 1001', category: 'ECONOMY', year: 2023, pricePerDay: 60,  managerId: sami.id },
    { brand: 'Renault', model: 'Clio',     plate: '100 TUN 1002', category: 'ECONOMY', year: 2022, pricePerDay: 70,  managerId: sami.id },
    { brand: 'VW',      model: 'Golf',     plate: '100 TUN 1003', category: 'COMPACT', year: 2024, pricePerDay: 110, managerId: sami.id },
    { brand: 'Toyota',  model: 'RAV4',     plate: '100 TUN 1004', category: 'SUV',     year: 2023, pricePerDay: 180, managerId: leila.id },
    { brand: 'BMW',     model: 'Série 5',  plate: '100 TUN 1005', category: 'LUXURY',  year: 2024, pricePerDay: 320, managerId: leila.id },
    { brand: 'Peugeot', model: '208',      plate: '100 TUN 1006', category: 'COMPACT', year: 2023, pricePerDay: 95,  managerId: null }, // non assignée
  ];
  for (const c of cars) {
    await prisma.car.upsert({ where: { plate: c.plate }, update: {}, create: c });
  }

  await prisma.user.upsert({
    where: { email: 'client@locacar.tn' },
    update: {},
    create: {
      name: 'Yassine Client',
      email: 'client@locacar.tn',
      password: demoPassword,
      role: 'CLIENT',
      customer: {
        create: { firstName: 'Yassine', lastName: 'Client', phone: '+216 20 000 000', driverLicense: 'TN-DEMO-0001' },
      },
    },
  });

  console.log('Données de démo créées (mot de passe démo : Password123!)');
}

console.log(`Admin prêt : ${adminEmail}`);
await prisma.$disconnect();