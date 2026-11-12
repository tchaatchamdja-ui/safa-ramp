import express from 'express';
import { prisma } from '../db.js';

const router = express.Router();

// Get all inspections with anomalies
router.get('/', async (req, res) => {
  try {
    const inspections = await prisma.inspection.findMany({
      omit: { signatureCdb: true }, // signature du CDB (image) exclue de la liste
      include: {
        anomalies: true
      },
      orderBy: { date: 'desc' }
    });
    res.json(inspections);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create/Import inspections in bulk
router.post('/import', async (req, res) => {
  try {
    const { data } = req.body; // Array of inspections with `anomalies` nested array
    const username = req.user?.username || 'Admin';

    // We use a transaction to insert everything safely
    const result = await prisma.$transaction(async (tx) => {
      let createdCount = 0;
      let updatedCount = 0;
      for (const insp of data) {
        // Check for duplicate (by date, pays, exploitant, aeronef, immat, vol)
        const keys = { 
          date: insp.date, 
          pays: insp.pays, 
          exploitant: insp.exploitant, 
          aeronef: insp.aeronef, 
          immatriculation: insp.immatriculation, 
          vol: insp.vol 
        };
        
        const existing = await tx.inspection.findFirst({
          where: keys
        });

        if (existing) {
          // Check if status or itemsInspectes need to be updated
          const statusChanged = existing.status !== (insp.status || "Inconnu");
          const itemsChanged = (insp.itemsInspectes || 0) > 0 && existing.itemsInspectes !== (insp.itemsInspectes || 0);

          if (statusChanged || itemsChanged) {
            await tx.inspection.update({
              where: { id: existing.id },
              data: {
                ...(statusChanged && { status: insp.status || "Inconnu" }),
                ...(itemsChanged && { itemsInspectes: insp.itemsInspectes || 0 })
              }
            });
            updatedCount++;
          }
          // Otherwise exact duplicate -> skip
        } else {
          // If not existing, create new
          await tx.inspection.create({
            data: {
              ...keys,
              status: insp.status || "Inconnu",
              itemsInspectes: insp.itemsInspectes || 0,
              anomalies: {
                create: (insp.anomalies || []).map(a => ({
                  itemCode: a.itemCode,
                  stdRef: a.stdRef,
                  description: a.description,
                  categorie: a.categorie,
                  action: a.action,
                  suivi: a.suivi || ""
                }))
              }
            }
          });
          createdCount++;
        }
      }
      return { createdCount, updatedCount };
    });

    if (result.createdCount > 0 || result.updatedCount > 0) {
      const logMsg = `Importation: ${result.createdCount} nouvelles, ${result.updatedCount} mises à jour.`;
      await prisma.auditLog.create({ data: { user: username, action: logMsg } });
    }

    res.status(201).json({ 
      message: `${result.createdCount} inspections créées, ${result.updatedCount} mises à jour.` 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete an inspection
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Deleting an inspection automatically deletes its anomalies because of onDelete: Cascade
    await prisma.inspection.delete({ where: { id } });
    
    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Suppression inspection ID: ${id}` } });

    res.json({ message: 'Inspection supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
