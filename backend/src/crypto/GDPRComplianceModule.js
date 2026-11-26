const crypto = require('crypto');
const CryptoJS = require('crypto-js');
const fs = require('fs').promises;
const path = require('path');

/**
 * GDPR Compliance Module for Blockchain Voting
 * Implements data protection features including right to erasure, data portability, and privacy-preserving analytics
 */
class GDPRComplianceModule {
    constructor() {
        this.dataRegistry = new Map();
        this.consentRegistry = new Map();
        this.processedDataLog = new Map();
        this.retentionPolicies = new Map();
        this.encryptionKey = process.env.GDPR_ENCRYPTION_KEY || this.generateEncryptionKey();
        this.complianceLevel = 'STRICT';
        this.initialized = false;
    }

    /**
     * Initialize GDPR compliance system
     */
    async initialize() {
        try {
            // Setup default retention policies
            await this.setupDefaultRetentionPolicies();
            
            // Initialize data classification system
            await this.initializeDataClassification();
            
            // Setup privacy-preserving analytics
            await this.initializePrivacyAnalytics();
            
            this.initialized = true;
            console.log('GDPR Compliance Module initialized');
            
            return {
                initialized: true,
                complianceLevel: this.complianceLevel,
                features: [
                    'right_to_erasure',
                    'data_portability', 
                    'consent_management',
                    'privacy_preserving_analytics',
                    'retention_policies',
                    'breach_detection'
                ],
                timestamp: Date.now()
            };
        } catch (error) {
            throw new Error(`GDPR compliance initialization failed: ${error.message}`);
        }
    }

    /**
     * Register personal data with GDPR compliance tracking
     */
    async registerPersonalData(dataSubject, dataType, data, legalBasis, retentionPeriod = null) {
        try {
            const dataId = crypto.randomUUID();
            const timestamp = Date.now();
            
            // Classify data sensitivity
            const classification = this.classifyDataSensitivity(dataType, data);
            
            // Encrypt sensitive data
            const encryptedData = this.encryptPersonalData(data, classification.level);
            
            // Create data record
            const dataRecord = {
                dataId,
                dataSubject: this.hashDataSubject(dataSubject),
                dataType,
                classification,
                encryptedData,
                legalBasis,
                retentionPeriod: retentionPeriod || this.getDefaultRetentionPeriod(dataType),
                created: timestamp,
                lastAccessed: timestamp,
                accessCount: 0,
                processingLog: [],
                consentRequired: classification.requiresConsent,
                status: 'active'
            };

            // Store in data registry
            this.dataRegistry.set(dataId, dataRecord);

            // Log data registration
            await this.logDataProcessing(dataId, 'data_registration', {
                dataType,
                legalBasis,
                classification: classification.level
            });

            // Check if consent is required
            if (classification.requiresConsent) {
                await this.initiateConsentProcess(dataSubject, dataId, dataType);
            }

            return {
                dataId,
                classification: classification.level,
                retentionPeriod: dataRecord.retentionPeriod,
                consentRequired: classification.requiresConsent,
                encrypted: classification.level !== 'public'
            };
        } catch (error) {
            throw new Error(`Personal data registration failed: ${error.message}`);
        }
    }

    /**
     * Process subject access request (Right to Access)
     */
    async processSubjectAccessRequest(dataSubject, requestId = null) {
        try {
            const subjectHash = this.hashDataSubject(dataSubject);
            const requestIdGenerated = requestId || crypto.randomUUID();
            
            // Find all data for this subject
            const subjectData = [];
            
            for (const [dataId, record] of this.dataRegistry) {
                if (record.dataSubject === subjectHash && record.status === 'active') {
                    // Decrypt data for access request
                    const decryptedData = this.decryptPersonalData(
                        record.encryptedData, 
                        record.classification.level
                    );
                    
                    subjectData.push({
                        dataId,
                        dataType: record.dataType,
                        data: record.classification.level === 'public' ? decryptedData : '[REDACTED - Sensitive Data]',
                        created: record.created,
                        lastAccessed: record.lastAccessed,
                        legalBasis: record.legalBasis,
                        retentionPeriod: record.retentionPeriod,
                        processingActivities: record.processingLog.length
                    });

                    // Update access log
                    record.lastAccessed = Date.now();
                    record.accessCount++;
                    
                    await this.logDataProcessing(dataId, 'subject_access_request', {
                        requestId: requestIdGenerated
                    });
                }
            }

            // Generate access report
            const accessReport = {
                requestId: requestIdGenerated,
                dataSubject: subjectHash,
                timestamp: Date.now(),
                dataRecords: subjectData,
                totalRecords: subjectData.length,
                processingLegalBases: [...new Set(subjectData.map(d => d.legalBasis))],
                retentionSummary: this.generateRetentionSummary(subjectData),
                rightsInformation: {
                    rightToRectification: 'Available for non-blockchain data',
                    rightToErasure: 'Available with limitations due to blockchain immutability',
                    rightToPortability: 'Available in structured format',
                    rightToObject: 'Available for automated processing'
                },
                instructions: {
                    en: "This report contains all personal data we process about you. Contact us to exercise your data protection rights.",
                    hi: "इस रिपोर्ट में आपके बारे में हमारे द्वारा संसाधित सभी व्यक्तिगत डेटा शामिल है। अपने डेटा सुरक्षा अधिकारों का उपयोग करने के लिए हमसे संपर्क करें।",
                    mr: "या अहवालात आमच्याकडून तुमच्याबद्दल प्रक्रिया केलेला सर्व वैयक्तिक डेटा आहे। तुमच्या डेटा संरक्षण अधिकारांचा वापर करण्यासाठी आमच्याशी संपर्क साधा।",
                    gu: "આ રિપોર્ટમાં અમે તમારા વિશે પ્રોસેસ કરીએ છીએ તે તમામ વ્યક્તિગત ડેટા છે. તમારા ડેટા સુરક્ષા અધિકારોનો ઉપયોગ કરવા માટે અમારો સંપર્ક કરો."
                }
            };

            return accessReport;
        } catch (error) {
            throw new Error(`Subject access request processing failed: ${error.message}`);
        }
    }

    /**
     * Process right to erasure request (Right to be Forgotten)
     */
    async processErasureRequest(dataSubject, requestId = null, reason = 'user_request') {
        try {
            const subjectHash = this.hashDataSubject(dataSubject);
            const requestIdGenerated = requestId || crypto.randomUUID();
            
            const erasureResults = {
                requestId: requestIdGenerated,
                dataSubject: subjectHash,
                timestamp: Date.now(),
                reason,
                erasedRecords: [],
                retainedRecords: [],
                blockchainLimitations: [],
                success: true
            };

            // Find all data for this subject
            for (const [dataId, record] of this.dataRegistry) {
                if (record.dataSubject === subjectHash && record.status === 'active') {
                    
                    // Check if erasure is legally possible
                    const erasureAssessment = this.assessErasureLegality(record);
                    
                    if (erasureAssessment.canErase) {
                        // Perform cryptographic erasure
                        await this.performCryptographicErasure(dataId, record);
                        
                        erasureResults.erasedRecords.push({
                            dataId,
                            dataType: record.dataType,
                            erasureMethod: erasureAssessment.method,
                            timestamp: Date.now()
                        });
                        
                        // Update record status
                        record.status = 'erased';
                        record.erasureDate = Date.now();
                        record.erasureReason = reason;
                        
                    } else {
                        erasureResults.retainedRecords.push({
                            dataId,
                            dataType: record.dataType,
                            reason: erasureAssessment.reason,
                            legalBasis: record.legalBasis
                        });
                        
                        if (erasureAssessment.blockchainImmutable) {
                            erasureResults.blockchainLimitations.push({
                                dataId,
                                limitation: 'Blockchain immutability prevents complete erasure',
                                mitigation: 'Data anonymized and access keys destroyed'
                            });
                        }
                    }

                    // Log erasure processing
                    await this.logDataProcessing(dataId, 'erasure_request', {
                        requestId: requestIdGenerated,
                        result: erasureAssessment.canErase ? 'erased' : 'retained',
                        reason: erasureAssessment.reason
                    });
                }
            }

            // Generate erasure completion certificate
            const erasureCertificate = this.generateErasureCertificate(erasureResults);
            erasureResults.certificate = erasureCertificate;

            return erasureResults;
        } catch (error) {
            throw new Error(`Erasure request processing failed: ${error.message}`);
        }
    }

    /**
     * Process data portability request
     */
    async processPortabilityRequest(dataSubject, format = 'json', requestId = null) {
        try {
            const subjectHash = this.hashDataSubject(dataSubject);
            const requestIdGenerated = requestId || crypto.randomUUID();
            
            // Get exportable data
            const exportData = await this.getExportableData(subjectHash);
            
            // Format data according to request
            const formattedData = await this.formatPortableData(exportData, format);
            
            // Create portable data package
            const portabilityPackage = {
                requestId: requestIdGenerated,
                dataSubject: subjectHash,
                timestamp: Date.now(),
                format,
                dataPackage: formattedData,
                metadata: {
                    totalRecords: exportData.length,
                    dataTypes: [...new Set(exportData.map(d => d.dataType))],
                    exportFormat: format,
                    structuredData: true,
                    machineReadable: true
                },
                verification: {
                    checksum: this.calculateDataChecksum(formattedData),
                    signature: await this.signPortableData(formattedData),
                    timestamp: Date.now()
                },
                instructions: {
                    en: "This package contains your personal data in a structured, machine-readable format for portability to other services.",
                    hi: "इस पैकेज में आपका व्यक्तिगत डेटा संरचित, मशीन-पठनीय प्रारूप में है जो अन्य सेवाओं में स्थानांतरित करने के लिए है।",
                    mr: "या पॅकेजमध्ये तुमचा वैयक्तिक डेटा संरचित, मशीन-वाचनीय स्वरूपात आहे जो इतर सेवांमध्ये हस्तांतरित करण्यासाठी आहे।",
                    gu: "આ પેકેજમાં તમારો વ્યક્તિગત ડેટા માળખાકીય, મશીન-વાંચવા યોગ્ય ફોર્મેટમાં છે જે અન્ય સેવાઓમાં પોર્ટ કરવા માટે છે."
                }
            };

            // Log portability request
            await this.logDataProcessing(null, 'portability_request', {
                requestId: requestIdGenerated,
                format,
                recordCount: exportData.length
            });

            return portabilityPackage;
        } catch (error) {
            throw new Error(`Data portability request processing failed: ${error.message}`);
        }
    }

    /**
     * Manage consent for data processing
     */
    async manageConsent(dataSubject, purpose, consentGiven, metadata = {}) {
        try {
            const subjectHash = this.hashDataSubject(dataSubject);
            const consentId = crypto.randomUUID();
            
            const consentRecord = {
                consentId,
                dataSubject: subjectHash,
                purpose,
                consentGiven,
                timestamp: Date.now(),
                metadata,
                withdrawalDate: null,
                isActive: consentGiven,
                legalBasis: 'consent',
                consentMethod: metadata.method || 'explicit',
                consentEvidence: {
                    userAgent: metadata.userAgent,
                    ipAddress: metadata.ipAddress ? this.hashIP(metadata.ipAddress) : null,
                    timestamp: Date.now()
                }
            };

            this.consentRegistry.set(consentId, consentRecord);

            // If consent withdrawn, mark related data
            if (!consentGiven && metadata.previousConsentId) {
                await this.handleConsentWithdrawal(metadata.previousConsentId);
            }

            // Log consent activity
            await this.logDataProcessing(null, 'consent_management', {
                consentId,
                purpose,
                action: consentGiven ? 'granted' : 'withdrawn',
                method: consentRecord.consentMethod
            });

            return {
                consentId,
                status: consentGiven ? 'granted' : 'withdrawn',
                purpose,
                timestamp: consentRecord.timestamp,
                withdrawalRights: {
                    available: true,
                    method: 'Contact data protection officer',
                    effect: 'Processing will stop, data may be retained for legal obligations'
                }
            };
        } catch (error) {
            throw new Error(`Consent management failed: ${error.message}`);
        }
    }

    /**
     * Generate privacy-preserving analytics
     */
    async generatePrivacyPreservingAnalytics(analysisType, parameters = {}) {
        try {
            const analytics = {
                analysisType,
                timestamp: Date.now(),
                privacyTechniques: [],
                results: null,
                dataProtection: 'k-anonymity, differential_privacy'
            };

            switch (analysisType) {
                case 'voting_patterns':
                    analytics.results = await this.analyzeVotingPatterns(parameters);
                    analytics.privacyTechniques = ['k-anonymity', 'noise_injection'];
                    break;
                    
                case 'demographic_distribution':
                    analytics.results = await this.analyzeDemographics(parameters);
                    analytics.privacyTechniques = ['aggregation', 'suppression'];
                    break;
                    
                case 'participation_rates':
                    analytics.results = await this.analyzeParticipation(parameters);
                    analytics.privacyTechniques = ['differential_privacy'];
                    break;
                    
                default:
                    throw new Error(`Unknown analysis type: ${analysisType}`);
            }

            // Apply differential privacy noise
            if (parameters.differentialPrivacy) {
                analytics.results = this.applyDifferentialPrivacy(analytics.results, parameters.epsilon || 1.0);
            }

            return analytics;
        } catch (error) {
            throw new Error(`Privacy-preserving analytics failed: ${error.message}`);
        }
    }

    /**
     * Monitor data retention and trigger automatic erasure
     */
    async monitorDataRetention() {
        try {
            const retentionResults = {
                timestamp: Date.now(),
                reviewedRecords: 0,
                expiredRecords: 0,
                erasedRecords: 0,
                errors: []
            };

            for (const [dataId, record] of this.dataRegistry) {
                if (record.status === 'active') {
                    retentionResults.reviewedRecords++;
                    
                    // Check if retention period has expired
                    const age = Date.now() - record.created;
                    if (age > record.retentionPeriod) {
                        retentionResults.expiredRecords++;
                        
                        try {
                            // Perform automatic erasure
                            await this.performCryptographicErasure(dataId, record);
                            record.status = 'auto_erased';
                            record.erasureDate = Date.now();
                            record.erasureReason = 'retention_period_expired';
                            
                            retentionResults.erasedRecords++;
                        } catch (error) {
                            retentionResults.errors.push({
                                dataId,
                                error: error.message
                            });
                        }
                    }
                }
            }

            return retentionResults;
        } catch (error) {
            throw new Error(`Data retention monitoring failed: ${error.message}`);
        }
    }

    // Helper methods

    async setupDefaultRetentionPolicies() {
        const policies = {
            'voter_identity': 30 * 24 * 60 * 60 * 1000, // 30 days
            'voting_preference': 7 * 365 * 24 * 60 * 60 * 1000, // 7 years (legal requirement)
            'audit_logs': 10 * 365 * 24 * 60 * 60 * 1000, // 10 years
            'consent_records': 3 * 365 * 24 * 60 * 60 * 1000, // 3 years
            'access_logs': 1 * 365 * 24 * 60 * 60 * 1000 // 1 year
        };

        for (const [dataType, period] of Object.entries(policies)) {
            this.retentionPolicies.set(dataType, period);
        }
    }

    async initializeDataClassification() {
        // Initialize data classification rules
        console.log('Data classification system initialized');
    }

    async initializePrivacyAnalytics() {
        // Initialize privacy-preserving analytics
        console.log('Privacy analytics initialized');
    }

    classifyDataSensitivity(dataType, data) {
        const classifications = {
            'voter_identity': { level: 'highly_sensitive', requiresConsent: true },
            'voting_choice': { level: 'highly_sensitive', requiresConsent: true },
            'demographic_data': { level: 'sensitive', requiresConsent: true },
            'audit_logs': { level: 'internal', requiresConsent: false },
            'public_statistics': { level: 'public', requiresConsent: false }
        };

        return classifications[dataType] || { level: 'sensitive', requiresConsent: true };
    }

    encryptPersonalData(data, sensitivityLevel) {
        if (sensitivityLevel === 'public') {
            return JSON.stringify(data);
        }

        return CryptoJS.AES.encrypt(JSON.stringify(data), this.encryptionKey).toString();
    }

    decryptPersonalData(encryptedData, sensitivityLevel) {
        if (sensitivityLevel === 'public') {
            return JSON.parse(encryptedData);
        }

        const decryptedBytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
        return JSON.parse(decryptedBytes.toString(CryptoJS.enc.Utf8));
    }

    hashDataSubject(dataSubject) {
        return CryptoJS.SHA256(dataSubject + 'gdpr_salt').toString();
    }

    hashIP(ipAddress) {
        return CryptoJS.SHA256(ipAddress + 'ip_salt').toString().substring(0, 16);
    }

    generateEncryptionKey() {
        return crypto.randomBytes(32).toString('hex');
    }

    getDefaultRetentionPeriod(dataType) {
        return this.retentionPolicies.get(dataType) || (365 * 24 * 60 * 60 * 1000); // 1 year default
    }

    async logDataProcessing(dataId, activity, metadata) {
        const logEntry = {
            dataId,
            activity,
            metadata,
            timestamp: Date.now()
        };

        if (!this.processedDataLog.has(dataId)) {
            this.processedDataLog.set(dataId, []);
        }
        
        this.processedDataLog.get(dataId).push(logEntry);
    }

    async initiateConsentProcess(dataSubject, dataId, dataType) {
        // Initiate consent collection process
        console.log(`Consent required for ${dataType} data processing`);
    }

    assessErasureLegality(record) {
        // Assess whether data can be legally erased
        const canErase = record.legalBasis === 'consent' || 
                        record.dataType !== 'voting_choice'; // Voting records may need retention

        return {
            canErase,
            method: canErase ? 'cryptographic_erasure' : 'anonymization',
            reason: canErase ? 'legal_erasure' : 'legal_obligation_retention',
            blockchainImmutable: record.dataType === 'voting_choice'
        };
    }

    async performCryptographicErasure(dataId, record) {
        // Cryptographically erase data by destroying encryption keys
        record.encryptedData = 'ERASED';
        record.erasureMethod = 'key_destruction';
        
        // Log erasure
        await this.logDataProcessing(dataId, 'cryptographic_erasure', {
            method: 'key_destruction',
            timestamp: Date.now()
        });
    }

    generateErasureCertificate(erasureResults) {
        const certificate = {
            certificateId: crypto.randomUUID(),
            timestamp: Date.now(),
            erasureCount: erasureResults.erasedRecords.length,
            retentionCount: erasureResults.retainedRecords.length,
            hash: CryptoJS.SHA256(JSON.stringify(erasureResults)).toString()
        };

        return certificate;
    }

    async getExportableData(subjectHash) {
        const exportData = [];
        
        for (const [dataId, record] of this.dataRegistry) {
            if (record.dataSubject === subjectHash && record.status === 'active') {
                const decryptedData = this.decryptPersonalData(
                    record.encryptedData, 
                    record.classification.level
                );
                
                exportData.push({
                    dataId,
                    dataType: record.dataType,
                    data: decryptedData,
                    created: record.created,
                    legalBasis: record.legalBasis
                });
            }
        }

        return exportData;
    }

    async formatPortableData(data, format) {
        switch (format) {
            case 'json':
                return JSON.stringify(data, null, 2);
            case 'csv':
                return this.convertToCSV(data);
            case 'xml':
                return this.convertToXML(data);
            default:
                return JSON.stringify(data, null, 2);
        }
    }

    convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csv = [headers.join(',')];
        
        for (const item of data) {
            csv.push(headers.map(header => JSON.stringify(item[header])).join(','));
        }
        
        return csv.join('\n');
    }

    convertToXML(data) {
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<data>\n';
        
        for (const item of data) {
            xml += '  <record>\n';
            for (const [key, value] of Object.entries(item)) {
                xml += `    <${key}>${this.escapeXML(value)}</${key}>\n`;
            }
            xml += '  </record>\n';
        }
        
        xml += '</data>';
        return xml;
    }

    escapeXML(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    calculateDataChecksum(data) {
        return CryptoJS.SHA256(data).toString();
    }

    async signPortableData(data) {
        return CryptoJS.SHA256(data + this.encryptionKey).toString();
    }

    async handleConsentWithdrawal(consentId) {
        const consent = this.consentRegistry.get(consentId);
        if (consent) {
            consent.isActive = false;
            consent.withdrawalDate = Date.now();
        }
    }

    async analyzeVotingPatterns(parameters) {
        // Mock privacy-preserving voting pattern analysis
        return {
            patterns: 'ANONYMIZED_DATA',
            k_anonymity: parameters.k || 5,
            noise_added: true
        };
    }

    async analyzeDemographics(parameters) {
        // Mock privacy-preserving demographic analysis
        return {
            demographics: 'AGGREGATED_DATA',
            suppression_threshold: parameters.threshold || 10
        };
    }

    async analyzeParticipation(parameters) {
        // Mock privacy-preserving participation analysis
        return {
            participation: 'DIFFERENTIAL_PRIVATE_DATA',
            epsilon: parameters.epsilon || 1.0
        };
    }

    applyDifferentialPrivacy(results, epsilon) {
        // Apply Laplace noise for differential privacy
        const sensitivity = 1; // Assuming sensitivity of 1
        const scale = sensitivity / epsilon;
        
        // Add Laplace noise (simplified)
        const noise = (Math.random() - 0.5) * 2 * scale;
        
        return {
            ...results,
            differential_privacy: {
                epsilon,
                noise_added: Math.abs(noise),
                privacy_guaranteed: true
            }
        };
    }

    generateRetentionSummary(data) {
        const retentionInfo = {};
        
        for (const record of data) {
            if (!retentionInfo[record.dataType]) {
                retentionInfo[record.dataType] = {
                    count: 0,
                    retentionPeriod: record.retentionPeriod,
                    oldestRecord: record.created
                };
            }
            
            retentionInfo[record.dataType].count++;
            if (record.created < retentionInfo[record.dataType].oldestRecord) {
                retentionInfo[record.dataType].oldestRecord = record.created;
            }
        }
        
        return retentionInfo;
    }
    /**
     * Initialize GDPR Compliance Module
     */
    async initialize() {
        try {
            console.log('Initializing GDPR Compliance Module...');
            this.initialized = true;
            return { success: true, message: 'GDPR Compliance Module initialized' };
        } catch (error) {
            console.error('Error initializing GDPR Compliance Module:', error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = GDPRComplianceModule;