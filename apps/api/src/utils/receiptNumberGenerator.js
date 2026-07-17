import 'dotenv/config';
import logger from './logger.js';
import pb from './pocketbaseClient.js';

/**
 * Generate next receipt number in format RCP-YYYY-NNNNN
 * @returns {Promise<string>} - Generated receipt number
 */
const generateReceiptNumber = async () => {
  logger.info('[generateReceiptNumber] Generating new receipt number');

  try {
    const receipts = await pb.collection('payment_receipts').getFullList({
      sort: '-created',
      limit: 1,
    });

    const currentYear = new Date().getFullYear();
    let nextNumber = 1;

    if (receipts.length > 0) {
      const lastReceipt = receipts[0];
      const lastReceiptNumber = lastReceipt.numero_recu;

      logger.info(`[generateReceiptNumber] Last receipt number: ${lastReceiptNumber}`);

      const match = lastReceiptNumber.match(/RCP-(\d{4})-(\d{5})/);

      if (match) {
        const lastYear = parseInt(match[1], 10);
        const lastNumber = parseInt(match[2], 10);

        if (lastYear === currentYear) {
          nextNumber = lastNumber + 1;
        } else {
          nextNumber = 1;
        }
      }
    }

    const paddedNumber = String(nextNumber).padStart(5, '0');
    const newReceiptNumber = `RCP-${currentYear}-${paddedNumber}`;

    logger.info(`[generateReceiptNumber] ✅ Generated receipt number: ${newReceiptNumber}`);
    return newReceiptNumber;
  } catch (error) {
    logger.error(`[generateReceiptNumber] Error generating receipt number: ${error.message}`);
    throw new Error(`Failed to generate receipt number: ${error.message}`);
  }
};

export { generateReceiptNumber };
