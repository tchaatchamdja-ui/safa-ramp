import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

const SAFA_ITEMS = [
  { code: 'A01', cat: 'Flight Deck', label: 'General Condition' }, { code: 'A02', cat: 'Flight Deck', label: 'Emergency Exit' }, { code: 'A03', cat: 'Flight Deck', label: 'Equipment' },
  { code: 'A04', cat: 'Flight Deck', label: 'Manuals' }, { code: 'A05', cat: 'Flight Deck', label: 'Checklists' }, { code: 'A06', cat: 'Flight Deck', label: 'Radio Navigation Charts' },
  { code: 'A07', cat: 'Flight Deck', label: 'Minimum Equipment List' }, { code: 'A08', cat: 'Flight Deck', label: 'Certificate of Registration' }, { code: 'A09', cat: 'Flight Deck', label: 'Noise certificate' },
  { code: 'A10', cat: 'Flight Deck', label: 'AOC or equivalent' }, { code: 'A11', cat: 'Flight Deck', label: 'Radio license' }, { code: 'A12', cat: 'Flight Deck', label: 'Certificate of Airworthiness' },
  { code: 'A13', cat: 'Flight Deck', label: 'Flight Preparation' }, { code: 'A14', cat: 'Flight Deck', label: 'Weight and balance sheet' }, { code: 'A15', cat: 'Flight Deck', label: 'Hand fire extinguishers' },
  { code: 'A16', cat: 'Flight Deck', label: 'Life jackets/flotation device' }, { code: 'A17', cat: 'Flight Deck', label: 'Harness' }, { code: 'A18', cat: 'Flight Deck', label: 'Oxygen equipment' },
  { code: 'A19', cat: 'Flight Deck', label: 'Flash light' }, { code: 'A20', cat: 'Flight Deck', label: 'Flight crew license' }, { code: 'A21', cat: 'Flight Deck', label: 'Journey log book' },
  { code: 'A22', cat: 'Flight Deck', label: 'Maintenance release' }, { code: 'A23', cat: 'Flight Deck', label: 'Defect notification and rectification' }, { code: 'A24', cat: 'Flight Deck', label: 'Preflight inspection' },
  { code: 'B01', cat: 'Safety/Cabin', label: 'General Internal Condition' }, { code: 'B02', cat: 'Safety/Cabin', label: 'Cabin Attendants Station/Crew Rest Area' }, { code: 'B03', cat: 'Safety/Cabin', label: 'First Aid Kit/Emergency Medical Kit' },
  { code: 'B04', cat: 'Safety/Cabin', label: 'Hand fire extinguishers' }, { code: 'B05', cat: 'Safety/Cabin', label: 'Life jackets/Flotation devices' }, { code: 'B06', cat: 'Safety/Cabin', label: 'Seat belt and seat condition' },
  { code: 'B07', cat: 'Safety/Cabin', label: 'Emergency exit, lightning and marking, Torches' }, { code: 'B08', cat: 'Safety/Cabin', label: 'Slides/Life Rafts, ELT' }, { code: 'B09', cat: 'Safety/Cabin', label: 'Oxygen Supply' },
  { code: 'B10', cat: 'Safety/Cabin', label: 'Safety instructions' }, { code: 'B11', cat: 'Safety/Cabin', label: 'Cabin crew members' }, { code: 'B12', cat: 'Safety/Cabin', label: 'Access to emergency exits' },
  { code: 'B13', cat: 'Safety/Cabin', label: 'Safety of passenger baggage' }, { code: 'B14', cat: 'Safety/Cabin', label: 'Seat capacity' },
  { code: 'C01', cat: 'Aircraft Condition', label: 'General External Condition' }, { code: 'C02', cat: 'Aircraft Condition', label: 'Doors and Hatches' }, { code: 'C03', cat: 'Aircraft Condition', label: 'Flight Controls' },
  { code: 'C04', cat: 'Aircraft Condition', label: 'Wheels, tyres and brakes' }, { code: 'C05', cat: 'Aircraft Condition', label: 'Undercarriage, skids/floats' }, { code: 'C06', cat: 'Aircraft Condition', label: 'Wheel well' },
  { code: 'C07', cat: 'Aircraft Condition', label: 'Powerplant and Pylon' }, { code: 'C08', cat: 'Aircraft Condition', label: 'Fan blades' }, { code: 'C09', cat: 'Aircraft Condition', label: 'Propellers, rotors main/tail' },
  { code: 'C10', cat: 'Aircraft Condition', label: 'Obvious repairs' }, { code: 'C11', cat: 'Aircraft Condition', label: 'Obvious unrepaired damage' }, { code: 'C12', cat: 'Aircraft Condition', label: 'Leakage' },
  { code: 'D01', cat: 'Cargo', label: 'General Condition of Cargo Compartment' }, { code: 'D02', cat: 'Cargo', label: 'Dangerous Goods' }, { code: 'D03', cat: 'Cargo', label: 'Safety of Cargo on Board' },
  { code: 'E01', cat: 'General', label: 'General' }
];

async function seedItems() {
  const itemsCount = await prisma.setting.count({ where: { type: 'items' } });
  
  if (itemsCount > 0) {
    await prisma.setting.deleteMany({ where: { type: 'items' } });
    console.log(`Deleted ${itemsCount} existing SAFA Items to cleanly reinsert them.`);
  }

  for (const item of SAFA_ITEMS) {
    await prisma.setting.create({
      data: {
        type: 'items',
        code: item.code,
        cat: item.cat,
        label: item.label,
        isActive: true
      }
    });
  }
  
  console.log('Successfully seeded SAFA_ITEMS!');
}

seedItems()
  .then(async () => await prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
