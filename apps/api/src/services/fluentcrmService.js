import 'dotenv/config';
import axios from 'axios';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';

const API_BASE_URL = process.env.FLUENTCRM_API_URL;
const API_KEY = process.env.FLUENTCRM_API_KEY;

// Create axios instance with default headers
const fluentcrmClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'X-API-KEY': API_KEY,
    'Content-Type': 'application/json',
  },
});

/**
 * Determine CRM segment based on property type
 * @param {string} propertyType - Property type from PocketBase
 * @returns {string} - Segment name (parcelle_seule, parcelle_construction, villa, hybrid)
 */
const determineCRMSegment = (propertyType) => {
  logger.info(`[determineCRMSegment] Determining segment for property type: ${propertyType}`);

  const segmentMap = {
    'parcelle_seule': 'parcelle_seule',
    'parcelle_construction': 'parcelle_construction',
    'villa': 'villa',
    'hybrid': 'hybrid',
  };

  const segment = segmentMap[propertyType] || 'parcelle_seule';
  logger.info(`[determineCRMSegment] Mapped to segment: ${segment}`);
  return segment;
};

/**
 * Get FluentCRM list ID by segment
 * @param {string} segment - Segment name
 * @returns {string} - List ID from environment variables
 */
const getListIdBySegment = (segment) => {
  logger.info(`[getListIdBySegment] Getting list ID for segment: ${segment}`);

  const listMap = {
    'parcelle_seule': process.env.FLUENTCRM_LIST_PARCELLE_SEULE,
    'parcelle_construction': process.env.FLUENTCRM_LIST_PARCELLE_CONSTRUCTION,
    'villa': process.env.FLUENTCRM_LIST_VILLA,
    'hybrid': process.env.FLUENTCRM_LIST_HYBRID,
  };

  const listId = listMap[segment];
  if (!listId) {
    logger.warn(`[getListIdBySegment] No list ID configured for segment: ${segment}`);
    throw new Error(`No list ID configured for segment: ${segment}`);
  }

  logger.info(`[getListIdBySegment] List ID for segment ${segment}: ${listId}`);
  return listId;
};

/**
 * Get FluentCRM automation ID by segment
 * @param {string} segment - Segment name
 * @returns {string} - Automation ID from environment variables
 */
const getAutomationIdBySegment = (segment) => {
  logger.info(`[getAutomationIdBySegment] Getting automation ID for segment: ${segment}`);

  const automationMap = {
    'parcelle_construction': process.env.FLUENTCRM_AUTOMATION_PARCELLE_CONSTRUCTION,
    'villa': process.env.FLUENTCRM_AUTOMATION_VILLA,
    'hybrid': process.env.FLUENTCRM_AUTOMATION_HYBRID,
  };

  const automationId = automationMap[segment];
  if (!automationId) {
    logger.warn(`[getAutomationIdBySegment] No automation ID configured for segment: ${segment}`);
    return null; // Not all segments have automations
  }

  logger.info(`[getAutomationIdBySegment] Automation ID for segment ${segment}: ${automationId}`);
  return automationId;
};

/**
 * Get or create tags in FluentCRM
 * @param {array} tagNames - Array of tag names to create/get
 * @returns {Promise<array>} - Array of tag objects with id and title
 */
const getOrCreateTags = async (tagNames) => {
  logger.info(`[getOrCreateTags] Processing tags: ${tagNames.join(', ')}`);

  if (!Array.isArray(tagNames) || tagNames.length === 0) {
    logger.warn('[getOrCreateTags] No tags provided');
    return [];
  }

  const tags = [];

  for (const tagName of tagNames) {
    try {
      logger.info(`[getOrCreateTags] Creating/getting tag: ${tagName}`);

      const response = await fluentcrmClient.post('/tags', {
        title: tagName,
      });

      if (response.data && response.data.data) {
        tags.push(response.data.data);
        logger.info(`[getOrCreateTags] ✅ Tag processed: ${tagName} (ID: ${response.data.data.id})`);
      }
    } catch (error) {
      logger.error(`[getOrCreateTags] Error processing tag ${tagName}: ${error.message}`);
      // Continue with other tags even if one fails
    }
  }

  logger.info(`[getOrCreateTags] ✅ Processed ${tags.length} tags`);
  return tags;
};

/**
 * Add tags to a contact in FluentCRM
 * @param {number} contactId - FluentCRM contact ID
 * @param {array} tagIds - Array of tag IDs to add
 * @returns {Promise<object>} - Response from FluentCRM API
 */
const addTagsToContact = async (contactId, tagIds) => {
  logger.info(`[addTagsToContact] Adding ${tagIds.length} tags to contact ${contactId}`);

  if (!Array.isArray(tagIds) || tagIds.length === 0) {
    logger.warn('[addTagsToContact] No tags to add');
    return { success: true, message: 'No tags to add' };
  }

  try {
    const response = await fluentcrmClient.post(`/contacts/${contactId}/tags`, {
      tags: tagIds,
    });

    logger.info(`[addTagsToContact] ✅ Tags added to contact ${contactId}`);
    return response.data;
  } catch (error) {
    logger.error(`[addTagsToContact] Error adding tags to contact ${contactId}: ${error.message}`);
    throw new Error(`Failed to add tags to contact: ${error.message}`);
  }
};

/**
 * Assign contact to a list in FluentCRM
 * @param {number} contactId - FluentCRM contact ID
 * @param {number} listId - FluentCRM list ID
 * @returns {Promise<object>} - Response from FluentCRM API
 */
const assignContactToList = async (contactId, listId) => {
  logger.info(`[assignContactToList] Assigning contact ${contactId} to list ${listId}`);

  try {
    const response = await fluentcrmClient.post(`/contacts/${contactId}/lists`, {
      lists: [listId],
    });

    logger.info(`[assignContactToList] ✅ Contact ${contactId} assigned to list ${listId}`);
    return response.data;
  } catch (error) {
    logger.error(`[assignContactToList] Error assigning contact to list: ${error.message}`);
    throw new Error(`Failed to assign contact to list: ${error.message}`);
  }
};

/**
 * Send automation email to a contact
 * @param {number} contactId - FluentCRM contact ID
 * @param {number} automationId - FluentCRM automation ID
 * @returns {Promise<object>} - Response from FluentCRM API
 */
const sendAutomationEmail = async (contactId, automationId) => {
  logger.info(`[sendAutomationEmail] Sending automation ${automationId} to contact ${contactId}`);

  try {
    const response = await fluentcrmClient.post(`/contacts/${contactId}/automations`, {
      automations: [automationId],
    });

    logger.info(`[sendAutomationEmail] ✅ Automation ${automationId} sent to contact ${contactId}`);
    return response.data;
  } catch (error) {
    logger.error(`[sendAutomationEmail] Error sending automation: ${error.message}`);
    throw new Error(`Failed to send automation email: ${error.message}`);
  }
};

/**
 * Sync contact to FluentCRM
 * @param {object} contactData - Contact data from PocketBase
 * @returns {Promise<object>} - Created/updated contact from FluentCRM
 */
const syncContactToFluentCRM = async (contactData) => {
  logger.info(`[syncContactToFluentCRM] Syncing contact: ${contactData.email}`);

  const { email, firstName, lastName, phone, propertyType } = contactData;

  if (!email) {
    logger.warn('[syncContactToFluentCRM] Email is required');
    throw new Error('Email is required for contact sync');
  }

  try {
    // Prepare contact payload
    const contactPayload = {
      email,
      first_name: firstName || '',
      last_name: lastName || '',
      phone: phone || '',
    };

    logger.info(`[syncContactToFluentCRM] Creating/updating contact with payload:`, contactPayload);

    // Create or update contact
    const contactResponse = await fluentcrmClient.post('/contacts', contactPayload);

    if (!contactResponse.data || !contactResponse.data.data) {
      logger.error('[syncContactToFluentCRM] Invalid response from FluentCRM');
      throw new Error('Invalid response from FluentCRM API');
    }

    const contact = contactResponse.data.data;
    logger.info(`[syncContactToFluentCRM] ✅ Contact synced: ${contact.id}`);

    // Determine segment and get list ID
    const segment = determineCRMSegment(propertyType);
    const listId = getListIdBySegment(segment);

    // Assign to list
    await assignContactToList(contact.id, listId);

    // Get or create tags
    const tagNames = ['synced', segment];
    const tags = await getOrCreateTags(tagNames);
    const tagIds = tags.map(t => t.id);

    // Add tags to contact
    if (tagIds.length > 0) {
      await addTagsToContact(contact.id, tagIds);
    }

    // Send automation email if applicable
    const automationId = getAutomationIdBySegment(segment);
    if (automationId) {
      await sendAutomationEmail(contact.id, automationId);
    }

    logger.info(`[syncContactToFluentCRM] ✅ Contact fully synced: ${contact.id}`);
    return contact;
  } catch (error) {
    logger.error(`[syncContactToFluentCRM] Error syncing contact: ${error.message}`);
    throw new Error(`Failed to sync contact to FluentCRM: ${error.message}`);
  }
};

/**
 * Sync order to FluentCRM
 * @param {object} orderData - Order data from PocketBase
 * @param {object} userData - User data from PocketBase
 * @returns {Promise<object>} - Sync result
 */
const syncOrderToFluentCRM = async (orderData, userData) => {
  logger.info(`[syncOrderToFluentCRM] Syncing order: ${orderData.id}`);

  if (!userData || !userData.email) {
    logger.warn('[syncOrderToFluentCRM] User data with email is required');
    throw new Error('User data with email is required');
  }

  try {
    // Sync contact first
    const contactData = {
      email: userData.email,
      firstName: userData.firstName || '',
      lastName: userData.lastName || '',
      phone: userData.phone || '',
      propertyType: orderData.propertyType || 'parcelle_seule',
    };

    logger.info(`[syncOrderToFluentCRM] Syncing contact for order...`);
    const contact = await syncContactToFluentCRM(contactData);

    // Add order-specific tags
    const orderTags = ['order', `order_${orderData.id}`];
    const tags = await getOrCreateTags(orderTags);
    const tagIds = tags.map(t => t.id);

    if (tagIds.length > 0) {
      await addTagsToContact(contact.id, tagIds);
    }

    logger.info(`[syncOrderToFluentCRM] ✅ Order synced successfully`);
    return {
      success: true,
      contactId: contact.id,
      orderId: orderData.id,
      message: 'Order synced to FluentCRM',
    };
  } catch (error) {
    logger.error(`[syncOrderToFluentCRM] Error syncing order: ${error.message}`);
    throw new Error(`Failed to sync order to FluentCRM: ${error.message}`);
  }
};

/**
 * Get all contacts from FluentCRM
 * @param {object} options - Query options (page, per_page, etc.)
 * @returns {Promise<array>} - Array of contacts
 */
const getContacts = async (options = {}) => {
  logger.info(`[getContacts] Fetching contacts from FluentCRM`);

  try {
    const response = await fluentcrmClient.get('/contacts', { params: options });

    if (!response.data || !response.data.data) {
      logger.error('[getContacts] Invalid response from FluentCRM');
      throw new Error('Invalid response from FluentCRM API');
    }

    logger.info(`[getContacts] ✅ Fetched ${response.data.data.length} contacts`);
    return response.data.data;
  } catch (error) {
    logger.error(`[getContacts] Error fetching contacts: ${error.message}`);
    throw new Error(`Failed to fetch contacts: ${error.message}`);
  }
};

/**
 * Get single contact from FluentCRM
 * @param {number} contactId - FluentCRM contact ID
 * @returns {Promise<object>} - Contact object
 */
const getContact = async (contactId) => {
  logger.info(`[getContact] Fetching contact ${contactId} from FluentCRM`);

  try {
    const response = await fluentcrmClient.get(`/contacts/${contactId}`);

    if (!response.data || !response.data.data) {
      logger.error(`[getContact] Invalid response from FluentCRM`);
      throw new Error('Invalid response from FluentCRM API');
    }

    logger.info(`[getContact] ✅ Fetched contact ${contactId}`);
    return response.data.data;
  } catch (error) {
    logger.error(`[getContact] Error fetching contact: ${error.message}`);
    throw new Error(`Failed to fetch contact: ${error.message}`);
  }
};

export {
  syncContactToFluentCRM,
  addTagsToContact,
  getOrCreateTags,
  assignContactToList,
  sendAutomationEmail,
  syncOrderToFluentCRM,
  determineCRMSegment,
  getListIdBySegment,
  getAutomationIdBySegment,
  getContacts,
  getContact,
};
