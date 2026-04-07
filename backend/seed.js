import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const INITIAL_STATES = [
  "Bénin", "Burkina Faso", "Cap Vert", "Côte d'Ivoire", "Gambie", "Ghana", "Guinée", 
  "Guinée-Bissau", "Libéria", "Mali", "Niger", "Nigéria", "Sénégal", "Sierra Leone", "Togo"
];

const EXPLOITANTS = ['Asky Airlines', 'Air Côte d\'Ivoire', 'Air Sénégal', 'Sky Mali', 'Air Burkina', 'Mauritania Airlines'];
const AERONEFS = ['B737-800', 'A320neo', 'A330-900', 'B737-500', 'E195', 'Q400'];
const CATEGORIES = ['Cat 1', 'Cat 2', 'Cat 3', 'Cat G'];
const ACTIONS = [
  { code: '1', label: 'Information au commandant de bord' },
  { code: '2', label: 'Information à l\'autorité e à l\'opérateur' },
  { code: '3a', label: 'Restriction de vol' },
  { code: '3b', label: 'Actions correctives avant le vol' },
  { code: '3c', label: 'Immobilisation de l’aéronef' }
];

async function main() {
  const count = await prisma.setting.count();
  if (count === 0) {
    for (const label of INITIAL_STATES) await prisma.setting.create({ data: { type: 'states', label } });
    for (const label of EXPLOITANTS) await prisma.setting.create({ data: { type: 'exploitants', label } });
    for (const label of AERONEFS) await prisma.setting.create({ data: { type: 'aeronefs', label } });
    for (const label of CATEGORIES) await prisma.setting.create({ data: { type: 'categories', label } });
    
    for (const act of ACTIONS) {
      await prisma.setting.create({ data: { type: 'actions', code: act.code, label: act.label } });
    }
  }

  // Seed Admin User
  const adminExists = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('admin', 10);
    await prisma.user.create({
      data: {
        fullName: 'Administrateur Principal',
        username: 'admin',
        password: hashedPassword,
        role: 'Administrateur',
        mustChangePassword: true,
        isActive: true
      }
    });
    console.log('Admin user created (admin/admin).');
  }

  console.log('Seeded settings successfully.');
}

main().then(async () => {
  await prisma.$disconnect()
}).catch(async (e) => {
  console.error(e)
  await prisma.$disconnect()
  process.exit(1)
});
