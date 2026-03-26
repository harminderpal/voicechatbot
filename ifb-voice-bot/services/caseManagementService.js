/**
 * Case Management Service
 * Handles case creation and status tracking
 */

const { v4: uuidv4 } = require('uuid');
const { logger } = require('../middleware/logger');

class CaseManagementService {
  constructor() {
    // In-memory store (use database in production)
    this.cases = new Map();
  }

  /**
   * Create new case
   */
  createCase(customerData) {
    const caseId = `IFB-${Date.now()}-${uuidv4().substring(0, 8).toUpperCase()}`;
    
    const caseData = {
      caseId,
      customerData: {
        name: customerData.name || 'Unknown',
        mobileNumber: customerData.mobileNumber,
        pincode: customerData.pincode,
        address: customerData.address || customerData.area || null,
      },
      productInfo: {
        type: customerData.productType,
        issue: customerData.issue,
        purchaseDate: customerData.purchaseDate || null,
      },
      metadata: {
        createdAt: new Date(),
        status: 'OPEN',
        priority: this.determinePriority(customerData.issue),
        escalationNeeded: false,
        language: customerData.language || 'hinglish',
        confirmation_status: 'confirmed',
      },
      notes: customerData.notes || [],
    };

    this.cases.set(caseId, caseData);
    
    logger.info('Case created', { 
      caseId, 
      mobileNumber: customerData.mobileNumber,
      productType: customerData.productType,
    });
    
    return caseData;
  }

  /**
   * Export case as structured service request JSON (as per spec)
   */
  toServiceRequestJSON(caseData) {
    return {
      intent: caseData.metadata?.intent || 'service_request',
      customer_name: caseData.customerData?.name || '',
      phone_number: caseData.customerData?.mobileNumber || '',
      address: caseData.customerData?.address || '',
      product: caseData.productInfo?.type || '',
      issue: caseData.productInfo?.issue || '',
      language: caseData.metadata?.language || 'hinglish',
      confirmation_status: caseData.metadata?.confirmation_status || 'confirmed',
      service_request_id: caseData.caseId,
      created_at: caseData.metadata?.createdAt,
      priority: caseData.metadata?.priority,
      status: caseData.metadata?.status,
    };
  }

  /**
   * Get case details
   */
  getCase(caseId) {
    const caseData = this.cases.get(caseId);
    if (!caseData) {
      logger.warn('Case not found', { caseId });
      return null;
    }
    return caseData;
  }

  /**
   * Update case status
   */
  updateCaseStatus(caseId, status) {
    const caseData = this.cases.get(caseId);
    if (!caseData) throw new Error('Case not found');
    
    caseData.metadata.status = status;
    logger.info('Case status updated', { caseId, status });
  }

  /**
   * Add note to case
   */
  addNoteToCase(caseId, note) {
    const caseData = this.cases.get(caseId);
    if (!caseData) throw new Error('Case not found');
    
    caseData.notes.push({
      timestamp: new Date(),
      content: note,
    });
  }

  /**
   * Determine priority based on issue
   */
  determinePriority(issue) {
    const criticalKeywords = ['water', 'fire', 'burn', 'danger', 'safety', 'accident'];
    const urgentKeywords = ['not working', 'broken', 'major damage', 'smell'];
    
    const lowerIssue = (issue || '').toLowerCase();
    
    if (criticalKeywords.some(keyword => lowerIssue.includes(keyword))) {
      return 'CRITICAL';
    }
    if (urgentKeywords.some(keyword => lowerIssue.includes(keyword))) {
      return 'HIGH';
    }
    return 'NORMAL';
  }

  /**
   * Generate case summary
   */
  generateCaseSummary(caseData) {
    return `
    Case ID: ${caseData.caseId}
    Customer: ${caseData.customerData.name}
    Phone: ${caseData.customerData.mobileNumber}
    Pincode: ${caseData.customerData.pincode}
    Product: ${caseData.productInfo.type}
    Issue: ${caseData.productInfo.issue}
    Status: ${caseData.metadata.status}
    Priority: ${caseData.metadata.priority}
    Created: ${caseData.metadata.createdAt.toLocaleString('hi-IN')}
    `;
  }
}

module.exports = new CaseManagementService();
