import 'dotenv/config';
import logger from './logger.js';
import pb from './pocketbaseClient.js';

/**
 * Generate next dossier number in format CPI-YYYY-NNNNN
 * @returns {Promise<string>} - Generated dossier number
 */
const generateDossierNumber = async () => {
  logger.info('[generateDossierNumber] Generating new dossier number');

  try {
    // Get the last order by created date
    const orders = await pb.collection('orders').getFullList({
      sort: '-created',
      limit: 1,
    });

    const currentYear = new Date().getFullYear();
    let nextNumber = 1;

    if (orders.length > 0) {
      const lastOrder = orders[0];
      const lastDossierNumber = lastOrder.numero_dossier;

      logger.info(`[generateDossierNumber] Last dossier number: ${lastDossierNumber}`);

      // Parse the last dossier number (format: CPI-YYYY-NNNNN)
      const match = lastDossierNumber.match(/CPI-(\d{4})-(\d{5})/);

      if (match) {
        const lastYear = parseInt(match[1], 10);
        const lastNumber = parseInt(match[2], 10);

        // If same year, increment the number; otherwise reset to 1
        if (lastYear === currentYear) {
          nextNumber = lastNumber + 1;
        } else {
          nextNumber = 1;
        }
      }
    }

    // Format the new dossier number
    const paddedNumber = String(nextNumber).padStart(5, '0');
    const newDossierNumber = `CPI-${currentYear}-${paddedNumber}`;

    logger.info(`[generateDossierNumber] ✅ Generated dossier number: ${newDossierNumber}`);
    return newDossierNumber;
  } catch (error) {
    logger.error(`[generateDossierNumber] Error generating dossier number: ${error.message}`);
    throw new Error(`Failed to generate dossier number: ${error.message}`);
  }
};

export { generateDossierNumber };
