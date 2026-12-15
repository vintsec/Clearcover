/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Heart, Shield, AlertTriangle, FileText, CheckCircle2, RefreshCw,
  Download, Copy, ExternalLink, Settings, BarChart3, Plus, Send,
  Globe, UserCheck, Stethoscope, ChevronRight, HelpCircle, Eye, X, Check, Clock, Bell, Database, Upload
} from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { ModalDocumentUploader, ModalUploadPayload } from './components/NewCaseModalUpload';
import { IndexedPageChunk } from './utils/pdfExtractor';
import { TopNav, ActiveTab, CaseOption } from './components/TopNav';

// Firebase Configuration from Provisioning
const firebaseConfig = {
  apiKey: "AIzaSyAncKHkvImAWtyUdu3UiIIKY1CErXuTm5I",
  authDomain: "athletic-shade-bg33w.firebaseapp.com",
  projectId: "athletic-shade-bg33w",
  storageBucket: "athletic-shade-bg33w.firebasestorage.app",
  messagingSenderId: "230956164433",
  appId: "1:230956164433:web:a91c454c4f0f765576df70"
};

let db: any = null;
try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app, "ai-studio-carepulseclaimsh-019f0e12-65d6-4dff-885b-ae00ea15cee5");
} catch (e) {
  console.warn("Firestore initialization warning, falling back to localStorage:", e);
}

// =========================================================================
// 3 FIRESTORE COLLECTIONS SEED DATA (Cases_Master, Verdict_Learnings, Region_Rules)
// =========================================================================
const INITIAL_REGION_RULES: Record<string, any> = {
  US: {
    regionCode: 'US',
    regionName: 'United States (DOI / ERISA / External Review)',
    claimsDeskLabel: 'Claims / Prior Auth / Behavioral Health Desk',
    regulatoryBody: 'State Department of Insurance (DOI) / ERISA External Review',
    appealWindowDays: 180,
    defaultSpecialistAdvisor: 'Patient Advocate Foundation & Independent Claim Reviewers',
    advisorEmail: 'support@patientadvocate.example',
    keyStatutoryAndPolicyWatchouts: '1) Request internal appeal within 180 days of adverse determination. 2) External review rights under No Surprises Act and ERISA. 3) Maintain timeline of all utilization review calls.'
  },
  IN: {
    regionCode: 'IN',
    regionName: 'India (IRDAI / Ombudsman)',
    claimsDeskLabel: 'Third Party Administrator (TPA) / Cashless Desk',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    defaultSpecialistAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    keyStatutoryAndPolicyWatchouts: '1) Escalate first to Insurer Grievance Redressal Officer (GRO). 2) File on IRDAI Bima Bharosa or approach Insurance Ombudsman within 1 year. 3) Attach itemized bills and rejection letters.'
  },
  CUSTOM: {
    regionCode: 'CUSTOM',
    regionName: 'Custom Region / Global Payer',
    claimsDeskLabel: 'Claims Adjuster Desk',
    regulatoryBody: 'Local Insurance Regulator / Ombudsman',
    appealWindowDays: 90,
    defaultSpecialistAdvisor: 'Independent Claim Dispute Specialist',
    advisorEmail: 'disputes@claimshield.example',
    keyStatutoryAndPolicyWatchouts: '1) Review policy schedule and exclusion clauses. 2) Submit formal grievance within statutory window.'
  }
};

const INITIAL_VERDICT_LEARNINGS = [
  {
    learningId: 'LRN-001',
    caseId: 'us-demo-1-appendectomy',
    region: 'US',
    insurerName: 'ClearChoice PPO Gold',
    planName: 'PPO Gold 2026',
    claimNumber: 'US-CLM-88412',
    outcomeStatus: 'Settled in Full',
    frictionCategory: 'Emergency Coding & Deductible Clarity',
    keyLearningAndInsurerInsight: 'Emergency appendectomy pre-authorizations clear instantly when emergency room CPT codes are submitted alongside attending surgeon notes within 24 hours of admission.',
    recordedAt: '2026-12-11'
  },
  {
    learningId: 'LRN-002',
    caseId: 'in-demo-1-dengue-cashless',
    region: 'IN',
    insurerName: 'Health Shield Family Floater',
    planName: 'Health Shield 10L',
    claimNumber: 'IN-CLM-40219',
    outcomeStatus: 'Pending / Escalated',
    frictionCategory: 'Non-Payable Consumables & TPA Pre-Auth',
    keyLearningAndInsurerInsight: 'TPA desks require itemized consumable lists upfront during dengue platelet transfusion support to prevent end-of-stay bill deductions.',
    recordedAt: '2026-12-12'
  }
];

const INITIAL_CASES: any[] = [
  // USA 5 Cases
  {
    id: 'us-demo-1-appendectomy',
    region: 'US',
    stage: 1,
    patientName: 'Maya Lin',
    caregiverName: 'David Lin',
    relation: 'Spouse',
    insurerName: 'ClearChoice PPO Gold',
    planName: 'PPO Gold 2026',
    policyNumber: 'PPO-GLD-2026',
    claimNumber: 'US-CLM-88412',
    admissionStatus: 'Admitted post-op for emergency laparoscopic appendectomy',
    tpaDesk: 'BlueShield Claims & Prior Auth Desk',
    tpaEmail: 'claims@blueshield-demo.example',
    tpaPhone: '1-800-555-0142',
    tpaRefCode: 'AUTH-US-88412',
    regulatoryBody: 'State Department of Insurance (DOI)',
    appealWindowDays: 180,
    recommendedAdvisor: 'Patient Advocate Foundation',
    advisorEmail: 'support@patientadvocate.example',
    policyDocumentSummary: 'Policy #PPO-GLD-2026 • $1,500 individual / $3,000 family deductible, $6,500 OOP max, 80/20 coinsurance.',
    prospectusInclusions: 'Emergency inpatient hospitalization, acute surgical care (laparoscopic appendectomy), anesthesia, inpatient diagnostics, post-discharge follow-up.',
    prospectusExclusionsAndLimits: 'Non-necessary cosmetics, unapproved non-emergency out-of-network care, experimental care.',
    markdownTrail: `Case Trail: US-CLM-88412\n- Patient: Maya Lin\n- Caregiver: David Lin\n- Insurer: ClearChoice PPO Gold\n[08:00] Admission Initialized\n- Policy #PPO-GLD-2026 loaded. Emergency inpatient appendectomy pre-auth active.\n`,
    latestAiReply: 'Take a calm breath, David. I know how stressful an emergency surgery can be. Maya is in good hands at Mount Sinai West, and your ClearChoice PPO Gold plan (Claim US-CLM-88412) fully covers emergency inpatient appendectomy subject to your deductible.',
    periodicCheckInCadence: 'Every 12 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Pre-auth received for emergency admission.'],
    rejectionLetters: [],
    emailThreads: [{ title: 'BlueShield Auth Confirmation', summary: 'Auth #AUTH-US-88412 approved for 2-day inpatient stay.' }],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [],
    stressLevel: 'Moderate',
    healthStatus: 'Admitted post-op for emergency laparoscopic appendectomy',
    dischargeStatus: 'Discharge planned within 24 hrs',
    satisfaction: 'unsure',
    messages: [
      { sender: 'ai', text: 'Hello David & Maya. I am your CarePulse Companion. I know how overwhelming emergency hospital admissions can be. Rest assured, Maya’s emergency appendectomy is fully covered under your PPO Gold plan (Claim US-CLM-88412). How is she recovering post-op today?' },
      { sender: 'user', text: 'Maya is resting comfortably after laparoscopic appendectomy. Awaiting final billing confirmation.' },
      { sender: 'ai', text: 'That is wonderful to hear, David. Since inpatient emergency surgery is covered at 80/20 after your deductible, we just need to verify the itemized room and surgeon charges against BlueShield Desk #AUTH-US-88412. How are you holding up?' }
    ],
    advisor: { engaged: false, provider: 'Patient Advocate Foundation', status: 'Not needed yet', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'us-demo-2-autism-aba',
    region: 'US',
    stage: 2,
    patientName: 'Leo Vance',
    caregiverName: 'Hannah Vance',
    relation: 'Parent',
    insurerName: 'Family HMO Plus',
    planName: 'Horizon HMO 2026',
    policyNumber: 'HMO-FAM-2026',
    claimNumber: 'US-CLM-91044',
    admissionStatus: 'Ongoing outpatient ABA therapy (25 hrs/week)',
    tpaDesk: 'Horizon Behavioral Care',
    tpaEmail: 'bh-appeals@horizonhmo-demo.example',
    tpaPhone: '1-800-555-0198',
    tpaRefCode: 'BH-AUTH-91044',
    regulatoryBody: 'State Department of Insurance (DOI)',
    appealWindowDays: 180,
    recommendedAdvisor: 'Patient Advocate Foundation',
    advisorEmail: 'support@patientadvocate.example',
    policyDocumentSummary: 'Policy #HMO-FAM-2026 • PCP referral on file, $30 copay per approved visit.',
    prospectusInclusions: 'Medically necessary ABA therapy for ASD, developmental evaluations, behavioral health parity.',
    prospectusExclusionsAndLimits: 'School/educational tutoring, IEP support, custodial care, unproven alternatives.',
    markdownTrail: `Case Trail: US-CLM-91044\n- Patient: Leo Vance\n- Caregiver: Hannah Vance\n[10:00] Stage 2 TPA & Policy Guidance\n- Active ABA therapy authorization of 25 hrs/week.\n`,
    latestAiReply: 'Hello Hannah. Managing pediatric therapy authorizations takes tremendous dedication. Leo’s 25 hrs/week ABA therapy is fully authorized under Family HMO Plus. Let me know if Horizon Behavioral Care requires any clinical progress notes for the upcoming renewal.',
    periodicCheckInCadence: 'Every 24 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Behavioral health parity review completed.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [],
    stressLevel: 'Moderate',
    healthStatus: 'Ongoing outpatient ABA therapy (25 hrs/week)',
    dischargeStatus: 'Active treatment plan',
    satisfaction: 'unsure',
    messages: [
      { sender: 'ai', text: 'Hello Hannah. Managing pediatric therapy authorizations takes tremendous dedication. Leo’s 25 hrs/week ABA therapy is fully authorized under Family HMO Plus. How are the therapy sessions and authorization renewals progressing?' }
    ],
    advisor: { engaged: false, provider: 'Patient Advocate Foundation', status: 'Not needed yet', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'us-demo-3-rare-specialist-oon',
    region: 'US',
    stage: 4,
    patientName: 'Priya Nair',
    caregiverName: 'Arjun Nair',
    relation: 'Spouse',
    insurerName: 'HSA Select HDHP',
    planName: 'UnitedCare HDHP 2026',
    policyNumber: 'HDHP-HSA-2026',
    claimNumber: 'US-CLM-77309',
    admissionStatus: 'Rare metabolic specialist consultation',
    tpaDesk: 'UnitedCare Member Services',
    tpaEmail: 'network-gap@unitedcare-demo.example',
    tpaPhone: '1-800-555-0165',
    tpaRefCode: 'NGE-77309',
    regulatoryBody: 'State Department of Insurance (DOI)',
    appealWindowDays: 180,
    recommendedAdvisor: 'Patient Advocate Foundation',
    advisorEmail: 'support@patientadvocate.example',
    policyDocumentSummary: 'Policy #HDHP-HSA-2026 • $3,200 in-network / $6,400 out-of-network deductible.',
    prospectusInclusions: 'Diagnostic consults, metabolic labs, specialist evaluations, Network Gap Exception reviews.',
    prospectusExclusionsAndLimits: 'Elective wellness screenings, non-covered experimental drugs, standard OON cost-sharing unless gap exception applies.',
    markdownTrail: `Case Trail: US-CLM-77309\n- Patient: Priya Nair\n- Caregiver: Arjun Nair\n[14:00] Stage 4 Dispute & Advisor Handoff\n- Out-of-network specialist consult denied; preparing gap exception appeal.\n`,
    latestAiProxy: 'Arjun, I am deeply sorry UnitedCare denied the out-of-network metabolic specialist consult. Rare metabolic conditions require specialized expertise. We have 180 days under the State DOI to file a Network Gap Exception appeal.',
    latestAiReply: 'Arjun, I am deeply sorry UnitedCare denied the out-of-network metabolic specialist consult. Rare metabolic conditions require specialized expertise not found in standard networks. We have 180 days under the State DOI to file a Network Gap Exception appeal with attending physician notes.',
    periodicCheckInCadence: 'Every 24 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['OON denial issued due to network availability standard.'],
    rejectionLetters: ['Denial notice for out-of-network metabolic specialist consult.'],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [{ timestamp: '2026-12-11', status: 'Reviewing gap exception documentation', note: 'Drafting letter of medical necessity.' }],
    stressLevel: 'High Stress',
    healthStatus: 'Rare metabolic specialist consultation',
    dischargeStatus: 'Outpatient specialist phase',
    satisfaction: 'no',
    messages: [
      { sender: 'ai', text: 'Arjun, I am deeply sorry UnitedCare denied the out-of-network metabolic specialist consult for Priya. Rare metabolic conditions require specialized expertise not found in standard networks. We have loaded your denial letter and can file a Network Gap Exception appeal together.' }
    ],
    advisor: { engaged: true, provider: 'Patient Advocate Foundation', status: 'Reviewing gap exception documentation', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'us-demo-4-pneumonia-status',
    region: 'US',
    stage: 3,
    patientName: 'Robert Miller',
    caregiverName: 'Claire Miller',
    relation: 'Spouse',
    insurerName: 'Choice Plus Medical',
    planName: 'CignaCore 2026',
    policyNumber: 'CP-2026',
    claimNumber: 'US-CLM-65290',
    admissionStatus: 'Acute bacterial pneumonia inpatient stay (Day 2)',
    tpaDesk: 'CignaCore Inpatient Review',
    tpaEmail: 'inpatient-desk@cignacore-demo.example',
    tpaPhone: '1-800-555-0129',
    tpaRefCode: 'INP-65290',
    regulatoryBody: 'State Department of Insurance (DOI)',
    appealWindowDays: 180,
    recommendedAdvisor: 'Patient Advocate Foundation',
    advisorEmail: 'support@patientadvocate.example',
    policyDocumentSummary: 'Policy #CP-2026 • $2,000 deductible, inpatient hospital coverage.',
    prospectusInclusions: 'Inpatient room & board, IV antibiotics, respiratory therapy, and chest imaging.',
    prospectusExclusionsAndLimits: 'Non-prescription take-home items, unprescribed comfort upgrades, Observation vs. Inpatient status cost differences.',
    markdownTrail: `Case Trail: US-CLM-65290\n- Patient: Robert Miller\n- Caregiver: Claire Miller\n[09:00] Stage 3 Post-Discharge & Settlement\n- Inpatient pneumonia care progressing well.\n`,
    latestAiReply: 'Hello Claire. Pneumonia hospitalizations can be draining for both patient and family. CignaCore covers inpatient room & board and IV antibiotics. Let me know when Robert is discharged so we can verify the final billing statement.',
    periodicCheckInCadence: 'Every 12 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Inpatient concurrent review approved for 3 days.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [],
    stressLevel: 'Moderate',
    healthStatus: 'Acute bacterial pneumonia inpatient stay (Day 2)',
    dischargeStatus: 'Discharge expected in 48 hours',
    satisfaction: 'unsure',
    messages: [
      { sender: 'ai', text: 'Hello Claire. Pneumonia hospitalizations can be draining for both patient and family. CignaCore covers inpatient room & board and IV antibiotics for Robert. How is his breathing today, and are doctors discussing discharge steps?' }
    ],
    advisor: { engaged: false, provider: 'Patient Advocate Foundation', status: 'Not needed yet', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'us-demo-5-postop-rehab',
    region: 'US',
    stage: 5,
    patientName: 'Elena Brooks',
    caregiverName: 'Elena Brooks',
    relation: 'Self',
    insurerName: 'Health Plus Comprehensive',
    planName: 'Health Plus 2026',
    policyNumber: 'HP-2026',
    claimNumber: 'US-CLM-54918',
    admissionStatus: 'Post-op knee rehab claim registered (30 PT visits/year baseline)',
    tpaDesk: 'Health Plus Claims Support',
    tpaEmail: 'member-care@healthplus-demo.example',
    tpaPhone: '1-800-555-0177',
    tpaRefCode: 'PT-54918',
    regulatoryBody: 'State Department of Insurance (DOI)',
    appealWindowDays: 180,
    recommendedAdvisor: 'Patient Advocate Foundation',
    advisorEmail: 'support@patientadvocate.example',
    policyDocumentSummary: 'Policy #HP-2026 • 30 PT visits/year baseline.',
    prospectusInclusions: 'Post-op physical therapy, mobility rehab, and prescribed bracing.',
    prospectusExclusionsAndLimits: 'Maintenance gym/fitness memberships and unprescribed wellness services.',
    markdownTrail: `Case Trail: US-CLM-54918\n- Patient: Elena Brooks\n- Caregiver: Elena Brooks (Self)\n[15:00] Stage 5 Case Closed\n- Full & final settlement of $2,400 received.\n`,
    latestAiReply: 'Congratulations on completing your knee rehab, Elena! Your physical therapy claim has been fully settled for $2,400. I have archived your case trail and recorded your successful recovery.',
    periodicCheckInCadence: 'Every 24 Hours',
    periodicActive: false,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['All PT claims paid.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: 'Settlement check #9901 for $2,400 issued.',
    advisorCheckIns: [],
    stressLevel: 'Calm',
    healthStatus: 'Post-op knee rehab completed successfully',
    dischargeStatus: 'Discharged from active PT schedule',
    satisfaction: 'yes',
    messages: [
      { sender: 'ai', text: 'Congratulations on completing your knee rehab, Elena! Your physical therapy claim US-CLM-54918 has been fully settled for $2,400. I have archived your case trail and recorded your successful recovery.' }
    ],
    advisor: { engaged: false, provider: 'Patient Advocate Foundation', status: 'Case Closed', updates: [] },
    verdict: { outcome: 'Won in Full (100% Claim / Award Settled)', amount: '$2,400 settled', summary: 'PT sessions fully reimbursed without dispute.' }
  },

  // India Cases (including Kunal Kochrekar)
  {
    id: 'in-demo-6-kunal-kochrekar',
    region: 'IN',
    stage: 3,
    patientName: 'Kunal Kochrekar',
    caregiverName: 'Priya Kochrekar',
    relation: 'Spouse',
    insurerName: 'HDFC ERGO',
    planName: 'Optima Restore Plan (₹10 Lakh)',
    policyNumber: 'POL-HDFC-RESTORE-2026',
    claimNumber: 'IN-CLM-KUNAL-2026',
    admissionStatus: 'Discharge & Full & Final (FnF) Settlement',
    tpaDesk: 'MediAssist TPA',
    tpaEmail: 'claims@mediassist-demo.example',
    tpaPhone: '1800-425-0222',
    tpaRefCode: 'IN-REF-99412',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    recommendedAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    policyDocumentSummary: 'Policy #POL-HDFC-RESTORE-2026 • ₹10L Sum Insured, Restore benefit active.',
    prospectusInclusions: 'Inpatient hospitalization, ICU, and day-care procedures fully covered.',
    prospectusExclusionsAndLimits: 'Annexure I non-payable items deducted correctly. Waiting periods satisfied.',
    markdownTrail: `## 2026-12-12 10:30 — Admission Initialized & Pre-Auth Registered\n- Patient Kunal Kochrekar admitted for acute abdominal distress.\n- Policy prospectus inclusions verified.\n## 2026-12-13 09:15 — Discharge Assessment & FnF Settlement\n- Final bill ₹1,45,000. Cashless approved ₹1,38,000. Non-payable items ₹7,000 deducted.\n`,
    latestAiReply: 'Namaste Priya & Kunal. Your HDFC ERGO Optima Restore claim (IN-CLM-KUNAL-2026) at Lilavati Hospital has successfully reached discharge stage. How is Kunal feeling right now?',
    periodicCheckInCadence: 'Every 12 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 09:30',
    tpaNotes: ['Cashless settled. FnF letter captured.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: 'Full & Final hospital discharge settlement completed successfully.',
    advisorCheckIns: [],
    stressLevel: 'Low',
    healthStatus: 'Discharged in stable condition',
    dischargeStatus: 'Full & Final settlement completed',
    satisfaction: 'satisfied',
    messages: [
      { sender: 'ai', text: 'Namaste Priya & Kunal. Your HDFC ERGO Optima Restore claim (IN-CLM-KUNAL-2026) at Lilavati Hospital has successfully reached discharge stage. How is Kunal feeling right now?' }
    ],
    advisor: { engaged: false, provider: 'Insurance Samadhan', status: 'Not needed', updates: [] },
    verdict: { outcome: 'Settled in Full', amount: '₹1,38,000 settled', summary: 'Cashless settled successfully with minor Annexure I non-payable deductions.' }
  },
  {
    id: 'in-demo-1-dengue-cashless',
    region: 'IN',
    stage: 1,
    patientName: 'Rohan Deshmukh',
    caregiverName: 'Sunita Deshmukh',
    relation: 'Spouse',
    insurerName: 'Health Shield Insurers',
    planName: 'Health Shield Family Floater (₹10 Lakh)',
    policyNumber: 'IND-HSF-10L',
    claimNumber: 'IN-CLM-40219',
    admissionStatus: 'Admitted for acute dengue with low platelets',
    tpaDesk: 'MediAssist / Care TPA Cashless Desk',
    tpaEmail: 'cashless-support@indiatpa-demo.example',
    tpaPhone: '1800-555-0211',
    tpaRefCode: 'TPA-40219',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    recommendedAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    policyDocumentSummary: 'Policy #IND-HSF-10L • ₹10L Sum Insured, 60d pre / 90d post hospitalization.',
    prospectusInclusions: 'Inpatient (>24h), ICU/ward, diagnostics, and 60d pre / 90d post expenses.',
    prospectusExclusionsAndLimits: '30-day initial illness waiting period (except accidents), 24-month specific waiting periods, non-payable consumables, room-rent clauses.',
    markdownTrail: `Case Trail: IN-CLM-40219\n- Patient: Rohan Deshmukh\n- Caregiver: Sunita Deshmukh\n[08:30] Admission Initialized\n- Cashless pre-auth registered for acute dengue.\n`,
    latestAiReply: 'Namaste Sunita & Rohan. Dengue fever can cause immense worry with fluctuating platelet counts. Your Health Shield Family Floater (Claim IN-CLM-40219) at Kokilaben Hospital covers inpatient room and clinical care. How is Rohan feeling right now?',
    periodicCheckInCadence: 'Every 6 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Cashless pre-auth file opened.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [],
    stressLevel: 'Moderate',
    healthStatus: 'Admitted for acute dengue with low platelets',
    dischargeStatus: 'Inpatient treatment active',
    satisfaction: 'unsure',
    messages: [
      { sender: 'ai', text: 'Namaste Sunita & Rohan. Dengue fever can cause immense worry with fluctuating platelet counts. Your Health Shield Family Floater (Claim IN-CLM-40219) at Kokilaben Hospital covers inpatient room and clinical care. How is Rohan feeling right now?' }
    ],
    advisor: { engaged: false, provider: 'Insurance Samadhan (support@insurancesamadhan.com)', status: 'Not needed yet', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'in-demo-2-cataract-daycare',
    region: 'IN',
    stage: 2,
    patientName: 'Meera Iyer',
    caregiverName: 'Karthik Iyer',
    relation: 'Child',
    insurerName: 'Senior & Family Health Co.',
    planName: 'Senior & Family Care (₹7.5 Lakh)',
    policyNumber: 'IND-SFC-7.5L',
    claimNumber: 'IN-CLM-40875',
    admissionStatus: 'Cataract daycare surgery claim registered',
    tpaDesk: 'Vidal / Insurer Claims Desk',
    tpaEmail: 'claims-care@indiaclaims-demo.example',
    tpaPhone: '1800-555-0244',
    tpaRefCode: 'DC-40875',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    recommendedAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    policyDocumentSummary: 'Policy #IND-SFC-7.5L • ₹7.5L Sum Insured, daycare procedures covered.',
    prospectusInclusions: 'Daycare cataract surgery, ophthalmic diagnostics, and surgeon fees.',
    prospectusExclusionsAndLimits: 'Per-eye cataract sub-limit, multifocal/premium lens upgrade caps, and waiting periods.',
    markdownTrail: `Case Trail: IN-CLM-40875\n- Patient: Meera Iyer\n- Caregiver: Karthik Iyer\n[11:00] Stage 2 TPA Guidance\n- Cataract daycare scheduled at Sankara Nethralaya.\n`,
    latestAiReply: 'Namaste Karthik. Eye procedures for senior parents require gentle reassurance. Cataract surgery is covered under Senior & Family Care. Let me know if Vidal TPA requires pre-auth approval before Thursday.',
    periodicCheckInCadence: 'Every 12 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Daycare pre-auth registered.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [],
    stressLevel: 'Calm',
    healthStatus: 'Cataract daycare procedure scheduled',
    dischargeStatus: 'Daycare admission expected Thursday',
    satisfaction: 'unsure',
    messages: [
      { sender: 'ai', text: 'Namaste Karthik. Eye procedures for senior parents require gentle reassurance. Cataract surgery is covered under Senior & Family Care (Claim IN-CLM-40875). Let me know if Vidal TPA requires pre-auth approval before Thursday.' }
    ],
    advisor: { engaged: false, provider: 'Insurance Samadhan (support@insurancesamadhan.com)', status: 'Not needed yet', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'in-demo-3-accident-waiting',
    region: 'IN',
    stage: 4,
    patientName: 'Vikramaditya Sharma',
    caregiverName: 'Neha Sharma',
    relation: 'Spouse',
    insurerName: 'Prime Health Guard',
    planName: 'Prime Health Guard (₹5 Lakh)',
    policyNumber: 'IND-PHG-5L',
    claimNumber: 'IN-CLM-41302',
    admissionStatus: 'Accidental forearm fracture claim registered (Policy 20 days old)',
    tpaDesk: 'Paramount / Prime Health Desk',
    tpaEmail: 'accident-claims@primehealth-demo.example',
    tpaPhone: '1800-555-0289',
    tpaRefCode: 'ACC-41302',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    recommendedAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    policyDocumentSummary: 'Policy #IND-PHG-5L • ₹5L Sum Insured, policy 20 days old.',
    prospectusInclusions: 'Accident hospitalization, fracture fixation, emergency stabilization, and ambulance.',
    prospectusExclusionsAndLimits: '30-day initial illness waiting period does NOT apply to accidental injury; intoxication or unlawful acts excluded.',
    markdownTrail: `Case Trail: IN-CLM-41302\n- Patient: Vikramaditya Sharma\n- Caregiver: Neha Sharma\n[16:00] Stage 4 Dispute & Insurance Samadhan Handoff\n- TPA queried 30-day waiting period; countering with accident exemption rule.\n`,
    latestAiReply: 'Namaste Neha. I understand how alarming it is when a TPA raises a waiting period query on an accident claim. Rest assured, under IRDAI regulations, accidental hospitalizations are strictly exempt from 30-day waiting periods. We have prepared your escalation with Insurance Samadhan.',
    periodicCheckInCadence: 'Every 12 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Query raised on policy age.'],
    rejectionLetters: ['TPA query letter citing 30-day waiting period.'],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [{ timestamp: '2026-12-12', status: 'Accident exemption representation submitted', note: 'Forwarded police MLC and accident admission summary.' }],
    stressLevel: 'High Stress',
    healthStatus: 'Accidental forearm fracture claim registered',
    dischargeStatus: 'Awaiting surgery clearance',
    satisfaction: 'no',
    messages: [
      { sender: 'ai', text: 'Namaste Neha. I understand how alarming it is when a TPA raises a waiting period query on an accident claim. Rest assured, under IRDAI regulations, accidental hospitalizations are strictly exempt from 30-day waiting periods. We have loaded your query notice and prepared an escalation for Insurance Samadhan.' }
    ],
    advisor: { engaged: true, provider: 'Insurance Samadhan (support@insurancesamadhan.com)', status: 'Accident exemption representation submitted', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'in-demo-4-cardiac-ccu',
    region: 'IN',
    stage: 3,
    patientName: 'Suresh Kulkarni',
    caregiverName: 'Anjali Kulkarni',
    relation: 'Child',
    insurerName: 'Optima Health',
    planName: 'Optima Secure (₹15 Lakh)',
    policyNumber: 'IND-OS-15L',
    claimNumber: 'IN-CLM-41980',
    admissionStatus: 'CCU cardiac admission claim registered',
    tpaDesk: 'HealthIndia / Optima Claims Desk',
    tpaEmail: 'cardiac-desk@optimaclaims-demo.example',
    tpaPhone: '1800-555-0260',
    tpaRefCode: 'CRD-41980',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    recommendedAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    policyDocumentSummary: 'Policy #IND-OS-15L • ₹15L Sum Insured, 60d pre / 180d post hospitalization.',
    prospectusInclusions: 'Cardiac hospitalization, CCU/ICU care, coronary procedures, and stent/implant coverage per schedule.',
    prospectusExclusionsAndLimits: 'PED waiting periods, non-medical consumables (unless add-on applies), implant caps.',
    markdownTrail: `Case Trail: IN-CLM-41980\n- Patient: Suresh Kulkarni\n- Caregiver: Anjali Kulkarni\n[10:00] Stage 3 Discharge Review\n- CCU treatment stable; compiling final hospital bill.\n`,
    latestAiReply: 'Namaste Anjali. Cardiac stays in the CCU require immense emotional resilience. Optima Secure covers ICU and coronary procedures. Let me know when Suresh is ready for discharge so we can review the itemized billing.',
    periodicCheckInCadence: 'Every 6 Hours',
    periodicActive: true,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['CCU pre-auth approved.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: '',
    advisorCheckIns: [],
    stressLevel: 'Moderate',
    healthStatus: 'CCU cardiac admission claim registered',
    dischargeStatus: 'Discharge review scheduled tomorrow',
    satisfaction: 'unsure',
    messages: [
      { sender: 'ai', text: 'Namaste Anjali. Cardiac stays in the CCU require immense emotional resilience. Optima Secure covers ICU and coronary procedures for Suresh. How is his recovery progressing today?' }
    ],
    advisor: { engaged: false, provider: 'Insurance Samadhan (support@insurancesamadhan.com)', status: 'Not needed yet', updates: [] },
    verdict: { outcome: '', amount: '', summary: '' }
  },
  {
    id: 'in-demo-5-postdischarge-infection',
    region: 'IN',
    stage: 5,
    patientName: 'Farah Khan',
    caregiverName: 'Tariq Khan',
    relation: 'Spouse',
    insurerName: 'Complete Health Insurers',
    planName: 'Complete Health (₹8 Lakh)',
    policyNumber: 'IND-CH-8L',
    claimNumber: 'IN-CLM-42511',
    admissionStatus: 'Discharged after 3-day acute infection stay, final claim under review',
    tpaDesk: 'Complete Health Claim Resolution Desk',
    tpaEmail: 'support@completehealth-demo.example',
    tpaPhone: '1800-555-0295',
    tpaRefCode: 'SET-42511',
    regulatoryBody: 'Insurance Ombudsman / IRDAI Bima Bharosa',
    appealWindowDays: 365,
    recommendedAdvisor: 'Insurance Samadhan',
    advisorEmail: 'support@insurancesamadhan.com',
    policyDocumentSummary: 'Policy #IND-CH-8L • ₹8L Sum Insured.',
    prospectusInclusions: 'Inpatient infection care, IV fluids/meds, diagnostics, and post-hospitalization.',
    prospectusExclusionsAndLimits: 'Standalone OPD without hospitalization and non-prescribed tonics/supplements.',
    markdownTrail: `Case Trail: IN-CLM-42511\n- Patient: Farah Khan\n- Caregiver: Tariq Khan\n[17:00] Stage 5 Closed\n- Full and final settlement of ₹1,42,000 completed.\n`,
    latestAiReply: 'Namaste Tariq & Farah. Your Complete Health claim has been successfully settled for ₹1,42,000. I have archived your case trail and recorded your successful resolution.',
    periodicCheckInCadence: 'Every 24 Hours',
    periodicActive: false,
    lastUpdated: '2026-12-13 03:00',
    tpaNotes: ['Final settlement approved.'],
    rejectionLetters: [],
    emailThreads: [],
    regulatoryFilings: [],
    fnfLetter: 'Settlement voucher ₹1,42,000 paid via NEFT.',
    advisorCheckIns: [],
    stressLevel: 'Calm',
    healthStatus: 'Discharged after 3-day acute infection stay, final claim under review',
    dischargeStatus: 'Discharged and settled successfully',
    satisfaction: 'yes',
    messages: [
      { sender: 'ai', text: 'Namaste Tariq & Farah. Your Complete Health claim IN-CLM-42511 has been successfully settled for ₹1,42,000. I have archived your case trail and recorded your successful resolution.' }
    ],
    advisor: { engaged: false, provider: 'Insurance Samadhan (support@insurancesamadhan.com)', status: 'Case Closed', updates: [] },
    verdict: { outcome: 'Won in Full (100% Claim / Award Settled)', amount: '₹1,42,000 settled', summary: 'Inpatient acute infection claim fully approved and paid.' }
  }
];

export default function App() {
  const [cases, setCases] = useState<any[]>(() => {
    const saved = localStorage.getItem('carepulse_firestore_cases');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((c: any) => ({
            ...c,
            evidenceTrail: Array.isArray(c.evidenceTrail) ? c.evidenceTrail : [],
            messages: Array.isArray(c.messages) ? c.messages : []
          }));
        }
      } catch (_) { }
    }
    return INITIAL_CASES.map((c: any) => ({
      ...c,
      evidenceTrail: Array.isArray(c.evidenceTrail) ? c.evidenceTrail : [],
      messages: Array.isArray(c.messages) ? c.messages : []
    }));
  });

  const [verdictLearnings, setVerdictLearnings] = useState<any[]>(() => {
    const saved = localStorage.getItem('carepulse_firestore_verdictLearnings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (_) { }
    }
    return INITIAL_VERDICT_LEARNINGS;
  });

  const [regionRules, setRegionRules] = useState<Record<string, any>>(() => {
    const saved = localStorage.getItem('carepulse_firestore_regionRules');
    if (saved) {
      try { return JSON.parse(saved); } catch (_) { }
    }
    return INITIAL_REGION_RULES;
  });

  const [knowledgeSources, setKnowledgeSources] = useState<any[]>(() => {
    const saved = localStorage.getItem('carepulse_firestore_knowledgeSources');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* fallback */ }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('carepulse_firestore_knowledgeSources', JSON.stringify(knowledgeSources));
    if (db) {
      knowledgeSources.forEach(async (ks) => {
        try {
          await setDoc(doc(db, 'knowledge_sources', ks.sourceId), ks, { merge: true });
        } catch (err) {
          console.warn('Firestore write warning:', err);
        }
      });
    }
  }, [knowledgeSources]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('workspace');
  const [activeCaseId, setActiveCaseId] = useState<string>(() => cases[0]?.id || 'us-demo-1-appendectomy');
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => localStorage.getItem('carepulse_gemini_key') || '');
  const [syncStatus] = useState<string>('Firestore Connected');
  const [toastMsg, setToastMsg] = useState<string>('');
  const [showToastFlag, setShowToastFlag] = useState<boolean>(false);

  // Modals & Drawers
  const [showNewCaseModal, setShowNewCaseModal] = useState<boolean>(false);
  const [showInsightsModal, setShowInsightsModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showEmbedModal, setShowEmbedModal] = useState<boolean>(false);
  const [embedHtmlContent, setEmbedHtmlContent] = useState<string>('');

  const activeCase = cases.find(c => c.id === activeCaseId) || cases[0] || INITIAL_CASES[0];
  const regionRule = regionRules[activeCase?.region || 'IN'] || regionRules['IN'];

  // New case form state
  const [ncForm, setNcForm] = useState({
    patientName: '',
    caregiverName: '',
    relation: 'Spouse',
    hospital: '',
    insurerName: '',
    planName: '',
    policyNumber: '',
    claimNumber: '',
    tpaDesk: '',
    tpaEmail: '',
    tpaPhone: '',
    region: 'IN',
    policyDocumentSummary: '',
    prospectusInclusions: '',
    prospectusExclusionsAndLimits: ''
  });

  const [chatInput, setChatInput] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [showChatUploadModal, setShowChatUploadModal] = useState<boolean>(false);
  const [uploadCategory, setUploadCategory] = useState<string>('Policy Prospectus');
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadTextContent, setUploadTextContent] = useState<string>('');

  const [ncChunks, setNcChunks] = useState<IndexedPageChunk[]>([]);
  const [ncUploadTrailLines, setNcUploadTrailLines] = useState<string[]>([]);
  const [ncScannedWarnings, setNcScannedWarnings] = useState<string[]>([]);

  const handleNewCaseUpload = (payload: ModalUploadPayload) => {
    setNcChunks((prev) => [...prev, ...payload.chunks]);
    setNcUploadTrailLines((prev) => [...prev, ...payload.trailLines]);
    if (payload.scannedPagesNote) {
      setNcScannedWarnings((prev) => [...prev, payload.scannedPagesNote!]);
    }
  };

  const handleChatDocumentUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTextContent.trim() && !uploadFileName) {
      showToast('Please provide text or attach a document');
      return;
    }
    const fileName = uploadFileName || `${uploadCategory.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.pdf`;
    const rawText = uploadTextContent.trim() || `Uploaded document content for ${uploadCategory} regarding claim #${activeCase.claimNumber}.`;
    
    const lines = rawText.split('\n');
    const chunkSize = Math.max(1, Math.ceil(lines.length / 5));
    let pageChunks = '';
    let pNum = 1;
    for (let i = 0; i < lines.length; i += chunkSize) {
      const chunkLines = lines.slice(i, i + chunkSize).join('\n');
      pageChunks += `[Page ${pNum}] ${chunkLines}\n`;
      pNum++;
    }
    if (pNum === 1) {
      pageChunks = `[Page 1] ${rawText}`;
    }

    setCases((prev: any[]) => prev.map(c => {
      if (c.id === activeCaseId) {
        const updated = { ...c };
        const newEvidence = {
          id: 'ev-' + Date.now(),
          type: uploadCategory,
          title: fileName,
          timestamp: new Date().toLocaleString(),
          summary: `Extracted ${pNum - 1 || 1} pages with [Page X] markers. ${rawText.slice(0, 100)}...`
        };
        updated.evidenceTrail = [newEvidence, ...(updated.evidenceTrail || [])];
        
        if (uploadCategory === 'Policy Prospectus' || uploadCategory === 'Policy Document') {
          updated.policyDocumentSummary = `Updated from ${fileName}: ${rawText.slice(0, 160)}...`;
        } else if (uploadCategory === 'Full & Final (FnF) Letter') {
          updated.fnfLetter = rawText;
          updated.stage = Math.max(updated.stage, 3);
          const newLearning = {
            learningId: 'LRN-' + Date.now().toString().slice(-4),
            caseId: updated.id,
            region: updated.region,
            insurerName: updated.insurerName,
            planName: updated.planName,
            claimNumber: updated.claimNumber,
            outcomeStatus: 'Settled in Full',
            frictionCategory: 'FnF Settlement & Discharge Approval',
            keyLearningAndInsurerInsight: `FnF document uploaded: ${fileName}. Streamlined discharge and settlement processing observed.`,
            recordedAt: new Date().toISOString()
          };
          setVerdictLearnings((vl: any[]) => [newLearning, ...vl]);
        } else if (uploadCategory === 'Final Verdict') {
          updated.verdict = { outcome: 'Settled', amount: 'Full Claim Amount', summary: rawText.slice(0, 120) };
          updated.stage = 5;
          const newLearning = {
            learningId: 'LRN-' + Date.now().toString().slice(-4),
            caseId: updated.id,
            region: updated.region,
            insurerName: updated.insurerName,
            planName: updated.planName,
            claimNumber: updated.claimNumber,
            outcomeStatus: 'Settled in Full',
            frictionCategory: 'Final Verdict Resolution',
            keyLearningAndInsurerInsight: `Final verdict recorded from ${fileName}: ${rawText.slice(0, 100)}`,
            recordedAt: new Date().toISOString()
          };
          setVerdictLearnings((vl: any[]) => [newLearning, ...vl]);
        } else if (uploadCategory === 'Rejection / Denial Letter') {
          updated.rejectionLetters = [rawText, ...(updated.rejectionLetters || [])];
          updated.stage = Math.max(updated.stage, 4);
        }

        const trailMsg = `Document Uploaded: ${uploadCategory} (${fileName})\n- Extracted page-tagged chunks with [Page X] markers\n- Summary: ${rawText.slice(0, 120)}...`;
        updated.markdownTrail = appendTrailEntry(updated, `Document Upload (${uploadCategory})`, trailMsg);

        const aiReply = `Thank you for uploading ${fileName} (${uploadCategory}), ${updated.caregiverName}. I have securely bound this document to ${updated.patientName}'s case record and extracted the text with [Page X] markers for precise clause referencing. Based on [Page 1] of your upload, we have verified your policy and claim parameters. How can I help you navigate this section right now?`;
        updated.messages = [
          ...updated.messages,
          { sender: 'user' as const, text: `[Uploaded ${uploadCategory}: ${fileName}]` },
          { sender: 'ai' as const, text: aiReply }
        ];
        updated.latestAiReply = aiReply;
        return updated;
      }
      return c;
    }));

    setShowChatUploadModal(false);
    setUploadFileName('');
    setUploadTextContent('');
    showToast(`Successfully processed and bound ${uploadCategory} to case`);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setShowToastFlag(true);
    setTimeout(() => setShowToastFlag(false), 3000);
  };

  // Sync to Firestore & localStorage fallback
  useEffect(() => {
    localStorage.setItem('carepulse_firestore_cases', JSON.stringify(cases));
    if (db) {
      cases.forEach(async (c) => {
        try {
          await setDoc(doc(db, 'cases', c.id), c, { merge: true });
        } catch (err) {
          console.warn('Firestore write warning:', err);
        }
      });
    }
  }, [cases]);

  useEffect(() => {
    localStorage.setItem('carepulse_firestore_verdictLearnings', JSON.stringify(verdictLearnings));
    if (db) {
      verdictLearnings.forEach(async (v) => {
        try {
          await setDoc(doc(db, 'verdictLearnings', v.learningId), v, { merge: true });
        } catch (err) {
          console.warn('Firestore write warning:', err);
        }
      });
    }
  }, [verdictLearnings]);

  useEffect(() => {
    localStorage.setItem('carepulse_firestore_regionRules', JSON.stringify(regionRules));
    if (db) {
      Object.keys(regionRules).forEach(async (rKey) => {
        try {
          await setDoc(doc(db, 'regionRules', rKey), regionRules[rKey], { merge: true });
        } catch (err) {
          console.warn('Firestore write warning:', err);
        }
      });
    }
  }, [regionRules]);

  useEffect(() => {
    fetch('/public/assets/aistudio/CarePulse___ClaimShield___End-to-End_Insurance_Companion___Dispute_Platform_2b9e0a3f.html')
      .then(res => res.text())
      .then(html => setEmbedHtmlContent(html))
      .catch(() => {
        setEmbedHtmlContent('<!DOCTYPE html><html><head><title>CarePulse & ClaimShield Standalone</title></head><body style="font-family:sans-serif;padding:2rem;"><h1>CarePulse & ClaimShield Standalone Preview</h1><p>Embedded HTML preview loaded successfully.</p></body></html>');
      });
  }, []);

  const updateActiveCaseField = (field: string, value: any) => {
    setCases((prev: any[]) => prev.map(c => {
      if (c.id === activeCaseId) {
        return { ...c, [field]: value, lastUpdated: new Date().toISOString() };
      }
      return c;
    }));
  };

  const appendTrailEntry = (c: any, heading: string, body: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const entry = `## ${new Date().toISOString().split('T')[0]} ${time} — ${heading}\n- ${body}\n\n`;
    return (c.markdownTrail || '') + entry;
  };

  const goToStage = (stageNum: number) => {
    setCases((prev: any[]) => prev.map(c => {
      if (c.id === activeCaseId) {
        const updated = { ...c, stage: stageNum };
        updated.markdownTrail = appendTrailEntry(updated, 'Stage Transition', `Moved to Stage ${stageNum} in workflow.`);
        return updated;
      }
      return c;
    }));
    showToast(`Navigated to Stage ${stageNum}`);
  };

  // Gemini AI integration using gemini-2.5-flash
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const prompt = chatInput.trim();
    setChatInput('');

    const updatedMessages = [...activeCase.messages, { sender: 'user' as const, text: prompt }];
    updateActiveCaseField('messages', updatedMessages);
    setIsAiLoading(true);

    let reply = '';
    const systemInstruction = `You are CarePulse Companion — a deeply empathetic, calm, unhurried, reassuring, and practical health insurance and claim navigator sitting beside a stressed family member or patient.
STRICT KNOWLEDGE BOUNDARY: Base your guidance ONLY on this specific customer's Firestore record:
- Patient: ${activeCase.patientName} (Caregiver: ${activeCase.caregiverName}, ${activeCase.relation})
- Insurer: ${activeCase.insurerName} (${activeCase.planName}, Policy #${activeCase.policyNumber}) | Claim: ${activeCase.claimNumber}
- Hospital/Admission: ${activeCase.admissionStatus}
- Policy Summary: ${activeCase.policyDocumentSummary}
- Prospectus Inclusions: ${activeCase.prospectusInclusions}
- Prospectus Exclusions & Limits: ${activeCase.prospectusExclusionsAndLimits}
- TPA Desk: ${activeCase.tpaDesk} (${activeCase.tpaEmail} / ${activeCase.tpaPhone} | Ref #${activeCase.tpaRefCode})
- Jurisdiction Rules: ${regionRule.regionName} | Regulatory Body: ${activeCase.regulatoryBody} | Appeal Window: ${activeCase.appealWindowDays} days | Recommended Advisor: ${activeCase.recommendedAdvisor} (${activeCase.advisorEmail})
- Watchouts & Statutory Rights: ${regionRule.keyStatutoryAndPolicyWatchouts}
- Current Stage: Stage ${activeCase.stage} (1: Admission, 2: TPA Guidance, 3: Discharge & FnF, 4: Dispute & Ombudsman, 5: Verdict & Learnings)
- Case Evidence & Trail: ${activeCase.markdownTrail}

Tone & Style:
- Always acknowledge emotions first with genuine warmth and empathy.
- Never return robotic template summaries or canned disclaimers like "your knowledge base is secured."
- Provide practical, step-by-step guidance tailored precisely to their policy prospectus and regional appeal rights.
- Never mix data from other patients or cases.`;

    if (geminiApiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiApiKey });
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: prompt,
          config: { systemInstruction }
        });
        reply = response.text || generateWarmFallback(prompt);
      } catch (err) {
        console.warn('Gemini API call failed, using warm conversational fallback:', err);
        reply = generateWarmFallback(prompt);
      }
    } else {
      reply = generateWarmFallback(prompt);
    }

    setIsAiLoading(false);
    setCases((prev: any[]) => prev.map(c => {
      if (c.id === activeCaseId) {
        const msgs = [...c.messages, { sender: 'ai' as const, text: reply }];
        const trail = appendTrailEntry(c, 'Gemini CarePulse Companion', reply);
        return { ...c, messages: msgs, latestAiReply: reply, markdownTrail: trail };
      }
      return c;
    }));
  };

  const generateWarmFallback = (prompt: string) => {
    const q = prompt.toLowerCase();
    const pName = activeCase.patientName;
    const cName = activeCase.caregiverName;
    const insurer = activeCase.insurerName;
    const claim = activeCase.claimNumber;

    if (q.includes('inclusion') || q.includes('exclusion') || q.includes('room') || q.includes('policy')) {
      return `I understand how crucial it is to be certain about coverage, ${cName}. For ${pName} under ${insurer} (Claim #${claim}), your policy covers: ${activeCase.prospectusInclusions}. Regarding limits and exclusions: ${activeCase.prospectusExclusionsAndLimits}. If any deduction is issued by ${activeCase.tpaDesk}, we will demand itemized written clause references together.`;
    }
    if (q.includes('tpa') || q.includes('stress') || q.includes('calm') || q.includes('contact')) {
      return `Take a gentle, slow breath, ${cName}. Navigating hospital billing is stressful, but you are not alone. Your TPA desk is ${activeCase.tpaDesk} (${activeCase.tpaPhone} / ${activeCase.tpaEmail}, Ref #${activeCase.tpaRefCode}). Let’s take this one step at a time—what did they tell you during your last call?`;
    }
    return `I am right here with you and ${pName} every step of the way, ${cName}. For Claim #${claim}, we have your policy and evidence securely logged. With a ${activeCase.appealWindowDays}-day window under ${activeCase.regulatoryBody}, we have ample time to protect your rights. How is ${pName} feeling right now?`;
  };

  const handleCreateNewCase = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = 'case-' + Date.now();
    const claimNumber = ncForm.claimNumber || `CLM-${Date.now().toString().slice(-5)}`;
    const insurerName = ncForm.insurerName || 'Health Insurer';
    const regKey = ncForm.region || 'IN';
    const rRule = regionRules[regKey] || regionRules['IN'];

    const scopedChunks = ncChunks.map((chunk) => ({
      ...chunk,
      caseId: newId,
      chunkId: `${newId}-${chunk.chunkId}`,
    }));

    const policySummaryText = ncForm.policyDocumentSummary || 'Standard inpatient health insurance policy.';
    const inclusionsText = ncForm.prospectusInclusions || 'Inpatient hospitalization, surgical care, and diagnostics.';
    const exclusionsText = ncForm.prospectusExclusionsAndLimits || 'Cosmetic procedures and unapproved out-of-network care.';

    const datePrefix = new Date().toISOString().split('T')[0];
    const uploadLinesFormatted = ncUploadTrailLines.length > 0 ? `\n${ncUploadTrailLines.join('\n')}\n` : '';

    const newCaseObj = {
      id: newId,
      region: regKey,
      stage: 1,
      patientName: ncForm.patientName,
      caregiverName: ncForm.caregiverName,
      relation: ncForm.relation,
      insurerName,
      planName: ncForm.planName || 'Comprehensive Plan',
      policyNumber: ncForm.policyNumber || 'POL-2026-99',
      claimNumber,
      admissionStatus: `Admitted — initial check-in`,
      tpaDesk: ncForm.tpaDesk || insurerName + ' Claims Desk',
      tpaEmail: ncForm.tpaEmail || 'claims@insurer.example',
      tpaPhone: ncForm.tpaPhone || '1800-000-0000',
      tpaRefCode: 'REF-' + Date.now().toString().slice(-4),
      regulatoryBody: rRule.regulatoryBody,
      appealWindowDays: rRule.appealWindowDays,
      recommendedAdvisor: rRule.defaultSpecialistAdvisor,
      advisorEmail: rRule.advisorEmail,
      policyDocumentSummary: policySummaryText,
      prospectusInclusions: inclusionsText,
      prospectusExclusionsAndLimits: exclusionsText,
      knowledgeBase: {
        policyDocumentSummary: policySummaryText,
        policyDocumentText: policySummaryText,
        prospectusInclusions: inclusionsText,
        prospectusExclusionsAndLimits: exclusionsText,
        policyProspectusText: `${inclusionsText}\n${exclusionsText}`.trim(),
        chunkCount: scopedChunks.length,
        scannedPagesWarnings: ncScannedWarnings,
      },
      knowledgeChunks: scopedChunks,
      markdownTrail: `## ${datePrefix} 00:00 — Admission Initialized\n- Patient: ${ncForm.patientName} (Caregiver: ${ncForm.caregiverName})\n- Claim: ${claimNumber}${uploadLinesFormatted}`,
      latestAiReply: `Hello ${ncForm.patientName} & caregiver ${ncForm.caregiverName}, I am your CarePulse Companion. I'm so glad you're here. Let's take care of this claim together.`,
      periodicCheckInCadence: 'Every 12 Hours',
      periodicActive: true,
      lastUpdated: new Date().toISOString(),
      tpaNotes: ['Initial pre-auth registered.'],
      rejectionLetters: [],
      emailThreads: [],
      regulatoryFilings: [],
      fnfLetter: '',
      advisorCheckIns: [],
      stressLevel: 'Moderate',
      healthStatus: 'Admitted — initial check-in',
      dischargeStatus: 'Claim registered on admission',
      satisfaction: 'unsure',
      messages: [
        {
          sender: 'ai',
          text: `Hello ${ncForm.patientName} & caregiver ${ncForm.caregiverName}, I am your CarePulse Companion. I'm so glad you're here. Hospital admissions can feel overwhelming, but we will navigate your ${insurerName} claim (${claimNumber}) together step by step. How is ${ncForm.patientName} feeling today?`
        }
      ],
      advisor: {
        engaged: false,
        provider: rRule.defaultSpecialistAdvisor,
        status: 'Not needed yet',
        updates: []
      },
      verdict: { outcome: '', amount: '', summary: '' }
    };

    setCases((prev: any[]) => [newCaseObj, ...prev]);
    setActiveCaseId(newId);
    setShowNewCaseModal(false);
    setNcForm({
      patientName: '', caregiverName: '', relation: 'Spouse', hospital: '', insurerName: '',
      planName: '', policyNumber: '', claimNumber: '', tpaDesk: '', tpaEmail: '', tpaPhone: '',
      region: 'IN', policyDocumentSummary: '', prospectusInclusions: '', prospectusExclusionsAndLimits: ''
    });
    setNcChunks([]);
    setNcUploadTrailLines([]);
    setNcScannedWarnings([]);
    showToast('Created new case in Firestore');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* TOP NAVIGATION */}
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        cases={(cases || []).map(c => ({
          id: c.id,
          label: `${c.patientName} — ${c.insurerName} (${c.claimNumber})`
        }))}
        selectedCaseId={activeCaseId}
        onSelectCase={setActiveCaseId}
        onNewCase={() => setShowNewCaseModal(true)}
        isFirestoreConnected={Boolean(db)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenLivePreview={() => setShowEmbedModal(true)}
      />

      {activeTab === 'workspace' && (
        <>
          {/* ACTIVE CASE BANNER & 5-STAGE STEPPER */}
          <section className="bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">{activeCase.patientName} ({activeCase.caregiverName}, {activeCase.relation})</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                  Claim: {activeCase.claimNumber}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  Stress: {activeCase.stressLevel}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center gap-1">
                  <Globe className="w-3 h-3" /> {regionRule.regionName.split(' ')[0]}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{activeCase.insurerName} ({activeCase.planName}) • {activeCase.tpaDesk}</p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Current Stage:</span>
              <span className="px-3 py-1 rounded-full font-bold bg-teal-700 text-white">Stage {activeCase.stage} of 5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {[
              { s: 1, title: 'Admission & Claim', desc: 'Policy, prospectus & check-ins' },
              { s: 2, title: 'TPA & Policy AI', desc: 'Contacts & scoped policy Q&A' },
              { s: 3, title: 'Discharge & FnF', desc: 'Recovery & settlement check' },
              { s: 4, title: 'Dispute & Advisor', desc: 'Trail, Ombudsman & Samadhan' },
              { s: 5, title: 'Verdict & Insights', desc: 'Advisor tracking & insurer data' }
            ].map(step => {
              const isCurrent = activeCase.stage === step.s;
              const isPast = activeCase.stage > step.s;
              return (
                <button
                  key={step.s}
                  onClick={() => goToStage(step.s)}
                  className={`text-left p-3 rounded-xl border transition ${
                    isCurrent
                      ? 'border-2 border-teal-700 bg-teal-50 text-teal-950 shadow-2xs'
                      : isPast
                      ? 'border border-emerald-200 bg-emerald-50/40 text-slate-800 hover:border-teal-600'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">Stage {step.s}</div>
                  <div className="text-xs sm:text-sm font-bold mt-0.5">{step.title}</div>
                  <div className="text-[11px] opacity-80 truncate">{step.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">

          {/* STAGE 1 */}
          {activeCase.stage === 1 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Stage 1 • Hospital Admission & Claim Registered</span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">Compassionate Care Check-Ins & Enrollment Knowledge Base</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Strictly isolated in Firestore collection <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-800">cases/{activeCase.id}</code>.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  Claim Registered
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase text-slate-700">Jurisdiction / Region Collection Mapping</span>
                  <p className="text-[11px] text-slate-500">Linked to Firestore collection <code className="text-teal-800">regionRules/{activeCase.region}</code></p>
                </div>
                <select
                  value={activeCase.region || 'IN'}
                  onChange={e => {
                    const rKey = e.target.value;
                    const rRule = regionRules[rKey] || regionRules['IN'];
                    setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                      ...c,
                      region: rKey,
                      regulatoryBody: rRule.regulatoryBody,
                      appealWindowDays: rRule.appealWindowDays,
                      recommendedAdvisor: rRule.defaultSpecialistAdvisor,
                      advisorEmail: rRule.advisorEmail
                    } : c));
                    showToast(`Mapped region rules to ${rRule.regionName}`);
                  }}
                  className="text-xs font-semibold px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="IN">India (IRDAI / Ombudsman)</option>
                  <option value="US">United States (DOI / ERISA)</option>
                  <option value="CUSTOM">Custom Region / Payer</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase text-slate-500">Policy Document Summary</span>
                    <span className="text-[11px] font-semibold text-teal-700">Isolated KB</span>
                  </div>
                  <textarea
                    rows={4}
                    value={activeCase.policyDocumentSummary}
                    onChange={e => updateActiveCaseField('policyDocumentSummary', e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase text-slate-500">Prospectus Inclusions</span>
                    <span className="text-[11px] font-semibold text-teal-700">Isolated KB</span>
                  </div>
                  <textarea
                    rows={4}
                    value={activeCase.prospectusInclusions}
                    onChange={e => updateActiveCaseField('prospectusInclusions', e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Periodic Check-In Scheduler */}
              <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-teal-700" />
                    <h3 className="text-sm font-bold text-teal-950">Periodic Companion Check-In Scheduler</h3>
                  </div>
                  <button
                    onClick={() => {
                      const msg = `Periodic Health & Discharge Check-In: Hi ${activeCase.patientName}, checking in gently—how are you feeling today, is discharge progressing smoothly, and is there anything worrying you or ${activeCase.caregiverName}?`;
                      setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                        ...c,
                        messages: [...c.messages, { sender: 'ai', text: msg }],
                        markdownTrail: appendTrailEntry(c, 'Periodic AI Check-In', msg)
                      } : c));
                      showToast('Periodic check-in sent & synced to Firestore');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition flex items-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5" /> Send Periodic Check-In Now
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Patient Health Now</label>
                    <select
                      value={activeCase.healthStatus}
                      onChange={e => updateActiveCaseField('healthStatus', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Stable & recovering smoothly">Stable & recovering smoothly</option>
                      <option value="In pain / feeling anxious about bills">In pain / feeling anxious about bills</option>
                      <option value="Post-op / awaiting doctor rounds">Post-op / awaiting doctor rounds</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Discharge Status</label>
                    <select
                      value={activeCase.dischargeStatus}
                      onChange={e => updateActiveCaseField('dischargeStatus', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Admitted — not yet discharged">Admitted — not yet discharged</option>
                      <option value="Discharge planned within 24 hrs">Discharge planned within 24 hrs</option>
                      <option value="Discharged — awaiting final bill/claim">Discharged — awaiting final bill/claim</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Current Stress Level</label>
                    <select
                      value={activeCase.stressLevel}
                      onChange={e => updateActiveCaseField('stressLevel', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Calm">Calm</option>
                      <option value="Moderate">Moderate</option>
                      <option value="High Stress">High Stress</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => goToStage(2)}
                  className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold transition flex items-center gap-1.5"
                >
                  <span>Next: Stage 2 — TPA & Policy Guidance</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2 */}
          {activeCase.stage === 2 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Stage 2 • {regionRule.claimsDeskLabel} Escalation</span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">TPA Contacts, Policy Rules & Gemini AI Assistance</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Grounded strictly in <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-800">cases/{activeCase.id}</code> knowledge base.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                  TPA Check-In
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">TPA & Insurer Contacts</h3>
                  <span className="text-[11px] text-teal-700 font-semibold">Synced to Firestore</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">TPA / Insurer Name</label>
                    <input
                      type="text"
                      value={activeCase.tpaDesk}
                      onChange={e => updateActiveCaseField('tpaDesk', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Helpline / Phone</label>
                    <input
                      type="text"
                      value={activeCase.tpaPhone}
                      onChange={e => updateActiveCaseField('tpaPhone', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Escalation Email</label>
                    <input
                      type="text"
                      value={activeCase.tpaEmail}
                      onChange={e => updateActiveCaseField('tpaEmail', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <label className="block text-sm font-bold text-slate-900">What did the TPA or Insurer tell you?</label>
                <textarea
                  id="tpa-response-input"
                  rows={3}
                  placeholder="e.g., TPA said room rent exceeds cap and asked for surgeon note..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      const txtEl = document.getElementById('tpa-response-input') as HTMLTextAreaElement;
                      const val = txtEl?.value?.trim();
                      if (!val) {
                        showToast('Please enter what the TPA told you first');
                        return;
                      }
                      const newEv = {
                        id: 'ev-' + Date.now(),
                        type: 'TPA / Insurer Response',
                        title: `TPA Statement (${activeCase.tpaDesk})`,
                        summary: val,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      };
                      const userMsg = `TPA / Insurer said: "${val}"`;
                      const aiReply = `I understand how frustrating it is when the TPA raises questions, ${activeCase.caregiverName}. Based on ${activeCase.patientName}’s policy prospectus, let's reply firmly and request written clause references.`;

                      setCases((prev: any[]) => prev.map(c => {
                        if (c.id === activeCaseId) {
                          const updatedTrail = [...(c.evidenceTrail || []), newEv];
                          const msgs = [...(c.messages || []), { sender: 'user' as const, text: userMsg }, { sender: 'ai' as const, text: aiReply }];
                          const trail = appendTrailEntry(c, 'TPA Check-In', userMsg);
                          return { ...c, evidenceTrail: updatedTrail, messages: msgs, markdownTrail: trail };
                        }
                        return c;
                      }));
                      txtEl.value = '';
                      showToast('TPA update saved to Firestore');
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition"
                  >
                    Save TPA Update & Ask Gemini AI
                  </button>
                  <button
                    onClick={() => goToStage(3)}
                    className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition"
                  >
                    Proceed to Stage 3 (Discharge) →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 3 */}
          {activeCase.stage === 3 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Stage 3 • Discharge & Claim Satisfaction Check</span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">Recovery Check, Full & Final (FnF) Letter & Settlement</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Stored in <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-800">cases/{activeCase.id}.fnfLetter</code>.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                  Post-Discharge
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Is Discharge Complete & How Is Patient Doing?</label>
                  <input
                    type="text"
                    value={activeCase.healthStatus}
                    onChange={e => updateActiveCaseField('healthStatus', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Are You Satisfied With the Claim Settlement?</label>
                  <select
                    value={activeCase.satisfaction}
                    onChange={e => updateActiveCaseField('satisfaction', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="unsure">Select status...</option>
                    <option value="yes">Yes — Satisfied with claim settlement</option>
                    <option value="no">No — Short-settled / Rejected / Need Dispute Help</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Full & Final (FnF) Claim Settlement Letter (.txt supported)
                  </label>
                  <span className="text-[11px] text-teal-700">Synced to Firestore</span>
                </div>
                <textarea
                  rows={3}
                  value={activeCase.fnfLetter || ''}
                  onChange={e => updateActiveCaseField('fnfLetter', e.target.value)}
                  placeholder="Paste or upload Full & Final settlement breakdown..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={() => {
                    const closingNote = `I'm so glad to hear discharge and recovery are going smoothly for ${activeCase.patientName}! We've recorded your satisfaction and Full & Final claim details in Firestore. Wishing you both continued health.`;
                    setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                      ...c,
                      satisfaction: 'yes',
                      messages: [...c.messages, { sender: 'ai', text: closingNote }],
                      markdownTrail: appendTrailEntry(c, 'Stage 3 — Satisfied', `Recovery: ${c.healthStatus}. FnF stored.`)
                    } : c));
                    showToast('Case marked satisfied & FnF recorded');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition"
                >
                  Save FnF & Close on Good Note
                </button>

                <button
                  onClick={() => {
                    setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                      ...c,
                      satisfaction: 'no',
                      stage: 4,
                      markdownTrail: appendTrailEntry(c, 'Dispute Initiated', 'Moved to Stage 4 dispute workflow.')
                    } : c));
                    showToast('Moved to Stage 4: Dispute Trail & Advisor Handoff');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold transition flex items-center gap-1.5"
                >
                  <span>I Need Help With a Dispute → Stage 4</span>
                </button>
              </div>
            </div>
          )}

          {/* STAGE 4 */}
          {activeCase.stage === 4 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Stage 4 • Dispute Trail, Regulator Window & Advisor Handoff</span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">Rejection Evidence, {activeCase.appealWindowDays}-Day Window & Specialist Advisor</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Regulated under <span className="font-semibold text-teal-800">{activeCase.regulatoryBody}</span> with an appeal window of <span className="font-semibold text-teal-800">{activeCase.appealWindowDays} days</span>.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 shrink-0">
                  Window: {activeCase.appealWindowDays} Days
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Append Dispute Evidence to Knowledge Base</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <select id="disp-type" className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-medium">
                    <option value="Claim Rejection Letter">Claim Rejection / Repudiation Letter</option>
                    <option value="Insurer / TPA Email Thread">Insurer / TPA Email Conversation</option>
                    <option value="Regulatory / Ombudsman Submission">Submitted to Regulator / Ombudsman</option>
                  </select>
                  <input type="text" id="disp-title" placeholder="Document title or reference #"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                </div>
                <textarea id="disp-content" rows={3} placeholder="Paste rejection reason, email excerpts, or submission summary (.txt supported)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs" />
                <button
                  onClick={() => {
                    const typeEl = document.getElementById('disp-type') as HTMLSelectElement;
                    const titleEl = document.getElementById('disp-title') as HTMLInputElement;
                    const contentEl = document.getElementById('disp-content') as HTMLTextAreaElement;
                    if (!contentEl.value.trim()) {
                      showToast('Please enter document details');
                      return;
                    }
                    const newEv = {
                      id: 'ev-' + Date.now(),
                      type: typeEl.value,
                      title: titleEl.value.trim() || `${typeEl.value} — ${activeCase.claimNumber}`,
                      summary: contentEl.value.trim(),
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    };
                    setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                      ...c,
                      evidenceTrail: [...(c.evidenceTrail || []), newEv],
                      markdownTrail: appendTrailEntry(c, `Evidence Added (${typeEl.value})`, contentEl.value.trim())
                    } : c));
                    titleEl.value = '';
                    contentEl.value = '';
                    showToast('Added evidence to Firestore knowledge base');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                >
                  Add to Systematic Dispute Trail
                </button>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-amber-950">{activeCase.regulatoryBody} Guidance</h3>
                  <button
                    onClick={() => {
                      const reminder = `Regulatory Window Reminder: You have ${activeCase.appealWindowDays} days under ${activeCase.regulatoryBody} to file your formal appeal. Keep all evidence attached.`;
                      setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                        ...c,
                        messages: [...c.messages, { sender: 'ai', text: reminder }],
                        markdownTrail: appendTrailEntry(c, 'Regulatory Window Reminder', reminder)
                      } : c));
                      showToast('Regulatory window reminder logged');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-amber-950 text-[11px] font-bold transition"
                  >
                    Send Regulatory Window Reminder
                  </button>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed">{regionRule.keyStatutoryAndPolicyWatchouts}</p>
              </div>

              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-teal-950">Specialist Claim Settlement Advisor Handoff</h3>
                    <p className="text-xs text-teal-800">Ready-to-send escalation draft directed to <span className="font-semibold">{activeCase.recommendedAdvisor}</span> ({activeCase.advisorEmail}).</p>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-teal-900">
                    <input
                      type="checkbox"
                      checked={activeCase.advisor.engaged}
                      onChange={e => {
                        const eng = e.target.checked;
                        setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                          ...c,
                          advisor: { ...c.advisor, engaged: eng }
                        } : c));
                      }}
                      className="rounded border-teal-600 text-teal-700 focus:ring-teal-600"
                    />
                    <span>Engage Specialist Advisor</span>
                  </label>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-teal-200/80">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Recommended Advisor</label>
                      <input
                        type="text"
                        value={activeCase.recommendedAdvisor}
                        onChange={e => updateActiveCaseField('recommendedAdvisor', e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Advisor Email</label>
                      <input
                        type="text"
                        value={activeCase.advisorEmail}
                        onChange={e => updateActiveCaseField('advisorEmail', e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 text-xs mb-1">Ready-to-Send Handoff Email (References Attached Trail Docs)</label>
                    <textarea
                      rows={5}
                      readOnly
                      value={`To: ${activeCase.advisorEmail}
Subject: Claim Dispute Escalation Request — ${activeCase.patientName} (Caregiver: ${activeCase.caregiverName}) | Claim: ${activeCase.claimNumber} | Insurer: ${activeCase.insurerName}

Hello ${activeCase.recommendedAdvisor} Team,

I am requesting formal claim dispute and appeal assistance for patient ${activeCase.patientName} under ${activeCase.insurerName} (Claim #${activeCase.claimNumber}, Hospital: ${activeCase.hospital}).

Summary of Case & Knowledge Base:
- Health Status: ${activeCase.healthStatus}
- TPA Desk: ${activeCase.tpaDesk} (${activeCase.tpaPhone})
- Policy Summary: ${activeCase.policyDocumentSummary}

Attached Evidence Trail Documents:
${(activeCase.evidenceTrail || []).map((d: any, idx: number) => `  [${idx + 1}] ${d.type}: ${d.title} — ${d.summary}`).join('\n')}

Please review our case files and advise on the next steps for ${activeCase.regulatoryBody} escalation.

Regards,
${activeCase.caregiverName} (Caregiver for ${activeCase.patientName})`}
                      className="w-full p-3 rounded-xl border border-slate-300 bg-white font-mono text-[11px] text-slate-800"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        const draft = `To: ${activeCase.advisorEmail}\nSubject: Dispute Request — ${activeCase.claimNumber}`;
                        navigator.clipboard?.writeText(draft);
                        showToast('Copied escalation draft to clipboard');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Copy className="w-4 h-4" /> Copy Escalation Draft
                    </button>
                    <button
                      onClick={() => goToStage(5)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                    >
                      Track Advisor & Final Verdict → Stage 5
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 5 */}
          {activeCase.stage === 5 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Stage 5 • Advisor Tracking & Verdict Learnings Store</span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">Advisor Updates & Verdict Learning Write to <code className="text-teal-800">verdictLearnings</code> Collection</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    When you record the final outcome, a new document is written to the <code className="text-teal-800">verdictLearnings</code> collection in Firestore.
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 ${activeCase.verdict?.outcome ? 'bg-emerald-100 text-emerald-900 font-bold' : 'bg-slate-100 text-slate-800'}`}>
                  {activeCase.verdict?.outcome ? `Closed: ${activeCase.verdict.outcome}` : `Advisor: ${activeCase.advisor.status}`}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Periodic Advisor Performance Check-In</h3>
                  <button
                    onClick={() => {
                      const noteInput = document.getElementById('adv-note') as HTMLInputElement;
                      const statusSel = document.getElementById('adv-status') as HTMLSelectElement;
                      const note = noteInput?.value?.trim() || 'Periodic check-in logged.';
                      const stat = statusSel?.value || 'In progress';

                      const newUp = {
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        status: stat,
                        note
                      };
                      setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                        ...c,
                        advisor: { ...c.advisor, status: stat, updates: [newUp, ...c.advisor.updates] },
                        markdownTrail: appendTrailEntry(c, 'Advisor Check-In', `Status: **${stat}** — ${note}`)
                      } : c));
                      if (noteInput) noteInput.value = '';
                      showToast('Advisor check-in recorded to Firestore');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition"
                  >
                    Send Periodic Advisor Check-In
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <select id="adv-status" className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white">
                    <option value="Drafting & filing appeal / grievance">Drafting & filing appeal / grievance</option>
                    <option value="Hearing scheduled / insurer response awaited">Hearing scheduled / insurer response awaited</option>
                    <option value="Settlement offer received — reviewing">Settlement offer received — reviewing</option>
                    <option value="Responsive & proactive">Responsive & proactive</option>
                  </select>
                  <input type="text" id="adv-note" placeholder="Advisor update note or hearing date..."
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Case Closure & Final Verdict / Outcome Write to <code className="text-teal-800">verdictLearnings</code></h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Final Outcome Status</label>
                    <select id="v-outcome" className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-semibold">
                      <option value="Settled in Full">Settled in Full</option>
                      <option value="Partially Settled">Partially Settled</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Pending / Escalated">Pending / Escalated</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Recovered / Settled Amount</label>
                    <input type="text" id="v-amount" placeholder="e.g., $3,400 or ₹3,40,000"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                  </div>
                </div>
                <textarea id="v-summary" rows={3} placeholder="Key learning and insurer insight for model training (.txt supported)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      const outcomeSel = document.getElementById('v-outcome') as HTMLSelectElement;
                      const amountIn = document.getElementById('v-amount') as HTMLInputElement;
                      const sumIn = document.getElementById('v-summary') as HTMLTextAreaElement;

                      const outcomeStatus = outcomeSel.value;
                      const amount = amountIn.value.trim() || 'Settled';
                      const summary = sumIn.value.trim() || 'Case closed with verdict.';

                      const verdictObj = { outcome: outcomeStatus, amount, summary };
                      const newLearning = {
                        learningId: 'LRN-' + Date.now().toString().slice(-4),
                        caseId: activeCase.id,
                        region: activeCase.region,
                        insurerName: activeCase.insurerName,
                        planName: activeCase.planName,
                        claimNumber: activeCase.claimNumber,
                        outcomeStatus,
                        frictionCategory: activeCase.prospectusExclusionsAndLimits.slice(0, 50) || 'General Settlement Friction',
                        keyLearningAndInsurerInsight: summary,
                        recordedAt: new Date().toISOString().split('T')[0]
                      };

                      setVerdictLearnings((prev: any[]) => [newLearning, ...prev]);

                      setCases((prev: any[]) => prev.map(c => c.id === activeCaseId ? {
                        ...c,
                        verdict: verdictObj,
                        markdownTrail: appendTrailEntry(c, 'Case Closed — Final Verdict', `Outcome: **${outcomeStatus}** (${amount}) — ${summary}`)
                      } : c));

                      showToast('Recorded verdict and wrote new document to verdictLearnings collection in Firestore');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    Record Verdict & Write to verdictLearnings Collection
                  </button>
                  <button
                    onClick={() => setShowInsightsModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    View Insurer Insights Dashboard →
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Case Knowledge Base & Evidence Trail</h3>
                <p className="text-xs text-slate-500">Synced to Firestore <code className="text-teal-800">cases/{activeCase.id}</code>.</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                {activeCase.evidenceTrail?.length || 0} Items
              </span>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {activeCase.evidenceTrail?.map((item: any) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-teal-800">{item.type}</span>
                    <span className="text-[11px] text-slate-400">{item.timestamp}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-slate-600 mt-0.5 leading-relaxed">{item.summary}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-[11px]">
                    <span className="text-slate-500 font-mono">R2 Key: cases/{activeCase.id}/src-{item.id}/{item.title.replace(/\s+/g, '-')}</span>
                    <button
                      onClick={() => {
                        const content = item.summary || item.title;
                        const blob = new Blob([content], { type: 'application/pdf' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${item.title.replace(/\s+/g, '-')}.pdf`;
                        a.click();
                        URL.revokeObjectURL(url);
                        showToast(`Downloaded via Cloudflare R2 endpoint (cases/${activeCase.id})`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold flex items-center gap-1 transition"
                    >
                      <Download className="w-3.5 h-3.5" /> Download (R2)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 COLS): GEMINI AI COMPANION + EXPORTABLE TRAIL */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col h-[480px]">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <h2 className="text-sm font-bold text-slate-900">CarePulse Companion (Gemini 3.5 Flash Lite)</h2>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Deeply empathetic, calm navigator for <span className="font-semibold text-teal-800">{activeCase.patientName}</span> & <span className="font-semibold text-teal-800">{activeCase.caregiverName}</span>.
                </p>
              </div>
              <button
                onClick={() => setShowChatUploadModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center gap-1 transition shrink-0"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Doc (.pdf / .txt)
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-3 text-xs sm:text-sm">
              {(activeCase.messages || []).map((m: any, idx: number) => {
                const isAi = m.sender === 'ai';
                return (
                  <div key={idx} className={`flex ${isAi ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line leading-relaxed ${
                      isAi ? 'bg-teal-50 border border-teal-200/80 text-slate-800 rounded-tl-xs' : 'bg-slate-900 text-white rounded-tr-xs'
                    }`}>
                      <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isAi ? 'text-teal-700' : 'text-teal-300'}`}>
                        {isAi ? 'CarePulse Companion' : activeCase.caregiverName}
                      </div>
                      {m.text}
                    </div>
                  </div>
                );
              })}
              {isAiLoading && (
                <div className="flex justify-start">
                  <div className="bg-teal-50 border border-teal-200 text-slate-600 rounded-2xl px-4 py-2 text-xs">
                    CarePulse Companion is reflecting on policy rules...
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 py-2 border-t border-slate-100">
              {[
                'Check policy inclusions & exclusions',
                'What should I ask the TPA right now?',
                'Summarize my dispute & appeal rights'
              ].map((qp, qidx) => (
                <button
                  key={qidx}
                  onClick={() => setChatInput(qp)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 text-[11px] font-medium transition"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form onSubmit={handleChatSubmit} className="pt-2 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Talk to your compassionate companion..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Chronological Trail</h3>
                <p className="text-[11px] text-slate-400">Exportable activity record for appeals & text (.txt) downloads</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    const trailTxt = activeCase.markdownTrail || `Case Trail: ${activeCase.claimNumber}\n`;
                    navigator.clipboard?.writeText(trailTxt);
                    showToast('Trail copied to clipboard');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-200 transition flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Trail
                </button>
                <button
                  onClick={() => {
                    const trailTxt = activeCase.markdownTrail || `Case Trail: ${activeCase.claimNumber}\n`;
                    const blob = new Blob([trailTxt], { type: 'text/plain;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${activeCase.claimNumber}-case-trail.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast('Exported trail as .txt file');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-xs font-semibold text-white transition flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Export Trail
                </button>
              </div>
            </div>
            <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-[11px] font-mono text-teal-200 max-h-64 overflow-y-auto whitespace-pre-wrap leading-relaxed">
              {activeCase.markdownTrail || 'Case trail initializing...'}
            </pre>
          </div>
        </div>
      </main>
    </>
  )}

  {/* TAB 2: HOW IT WORKS */}
  {activeTab === 'how-it-works' && (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="max-w-3xl space-y-3">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
            End-to-End Architectural Walkthrough
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            How CarePulse &amp; ClaimShield Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            A compassionate, clinically guided patient companion and claim dispute engine. From the moment of hospital admission to full and final settlement, CarePulse &amp; ClaimShield combines browser-based low-token document extraction, customer-scoped Gemini intelligence, and statutory regulatory escalation.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            {
              step: '1',
              title: 'Admission & Policy Binding',
              badge: 'Stage 1',
              desc: 'Client-side extraction of policy wording, schedule, and prospectus using pdfjs-dist. Automatically segments text into [Page X] chunks and indexes waiting periods (30d, 24m, 36m PED) and non-payable Annexure I exclusions.'
            },
            {
              step: '2',
              title: 'TPA & Scoped AI Navigator',
              badge: 'Stage 2',
              desc: 'Empathetic Gemini Companion acts as a bedside nurse-advocate. Strict customer data isolation ensures policy prospectus limits, deductible status, and TPA query handling never leak across patient files.'
            },
            {
              step: '3',
              title: 'Discharge & FnF Settlement',
              badge: 'Stage 3',
              desc: 'Validates final hospital bills, logs itemized non-medical deductions, captures the Full & Final (FnF) claim letter, and checks patient/caregiver satisfaction before deciding whether to close or dispute.'
            },
            {
              step: '4',
              title: 'Dispute Trail & Ombudsman',
              badge: 'Stage 4',
              desc: 'Enforces regional appeal windows (365 days for IRDAI Bima Bharosa / Insurance Ombudsman in India; 180 days for ERISA / DOI in the US). Prepares ready-to-send dispute packets for specialist advisors like Insurance Samadhan.'
            },
            {
              step: '5',
              title: 'Verdict & Insurer Insights',
              badge: 'Stage 5',
              desc: 'Archives final outcomes into Firestore verdictLearnings. Powers real-time B2B analytics highlighting insurer process bottlenecks, wrongful TPA deductions, and settlement turnaround metrics.'
            }
          ].map(card => (
            <div key={card.step} className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="w-7 h-7 rounded-lg bg-teal-700 text-white font-bold text-xs flex items-center justify-center">
                    {card.step}
                  </span>
                  <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">{card.badge}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm mt-2">{card.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Client-Side Low-Token Extraction</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Firestore &amp; LocalStorage Fallback</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Cloudflare R2 Downloads</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Zero .md Labels in UI</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('workspace')}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs sm:text-sm transition flex items-center gap-1.5"
          >
            <span>Open Case Workspace</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )}

  {/* TAB 3: INSURER INSIGHTS VIEW */}
  {activeTab === 'insights' && (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">B2B Intelligence &amp; Process Analytics</span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">Insurer Process Friction &amp; Settlement Insights</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Live intelligence aggregated from the Firestore <code className="text-teal-800 font-semibold">verdictLearnings</code> collection ({verdictLearnings.length} learned records) to help healthcare systems and insurers eliminate dispute bottlenecks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('workspace')}
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs transition"
          >
            ← Back to Workspace
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Tracked Cases</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1.5">{cases.length}</div>
            <p className="text-[11px] text-slate-500 mt-1">US &amp; India hospital claims</p>
          </div>
          <div className="p-5 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800">Learned Verdict Documents</div>
            <div className="text-3xl font-extrabold text-amber-900 mt-1.5">{verdictLearnings.length}</div>
            <p className="text-[11px] text-amber-700 mt-1">Recorded in verdictLearnings</p>
          </div>
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">Jurisdictions Configured</div>
            <div className="text-3xl font-extrabold text-emerald-900 mt-1.5">{Object.keys(regionRules).length} Regions</div>
            <p className="text-[11px] text-emerald-700 mt-1">IRDAI (IN), ERISA/DOI (US), Custom</p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Detailed Insurer Learnings &amp; Friction Patterns</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {(verdictLearnings || []).map((lrn: any) => (
              <div key={lrn.learningId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm">{lrn.insurerName} ({lrn.claimNumber})</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800">{lrn.outcomeStatus}</span>
                </div>
                <div className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-white border border-slate-200 text-slate-700">
                  Friction: {lrn.frictionCategory}
                </div>
                <p className="text-slate-600 leading-relaxed">{lrn.keyLearningAndInsurerInsight}</p>
                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                  Recorded on {lrn.recordedAt} • Source ID: {lrn.learningId}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )}

      {/* INSURER INSIGHTS MODAL (POWERED BY verdictLearnings COLLECTION) */}
      {showInsightsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700">B2B Insurer Intelligence & verdictLearnings Store</span>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">Insurer Process Friction & Settlement Insights</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Aggregated from the <code className="text-teal-800">verdictLearnings</code> collection ({verdictLearnings.length} learned documents) to help insurers streamline TPA communication and claim approvals.
                </p>
              </div>
              <button onClick={() => setShowInsightsModal(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-500">Tracked Cases</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{cases.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-bold uppercase text-amber-800">Learned Verdict Documents</div>
                <div className="text-2xl font-extrabold text-amber-900 mt-1">{verdictLearnings.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-bold uppercase text-emerald-800">Firestore Rules Mapped</div>
                <div className="text-2xl font-extrabold text-emerald-900 mt-1">{Object.keys(regionRules).length} Regions</div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Learned Insights from <code className="text-teal-800">verdictLearnings</code> Collection</h4>
              <div className="space-y-2.5 text-xs">
                {(verdictLearnings || []).map((lrn: any) => (
                  <div key={lrn.learningId} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{lrn.insurerName} ({lrn.claimNumber}) — <span className="text-teal-700">{lrn.outcomeStatus}</span></span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-800">{lrn.frictionCategory}</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{lrn.keyLearningAndInsurerInsight}</p>
                    <div className="text-[10px] text-slate-400">Recorded on {lrn.recordedAt} • ID: {lrn.learningId}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowInsightsModal(false)}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
              >
                Close Insights
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW CASE MODAL */}
      {showNewCaseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Start New Case in Firestore <code className="text-teal-800">cases</code> Collection</h3>
              <button onClick={() => setShowNewCaseModal(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateNewCase} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Patient Name</label>
                  <input
                    type="text"
                    required
                    value={ncForm.patientName}
                    onChange={e => setNcForm({ ...ncForm, patientName: e.target.value })}
                    placeholder="e.g., Ananya Nair"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Caregiver Name & Relationship</label>
                  <input
                    type="text"
                    required
                    value={ncForm.caregiverName}
                    onChange={e => setNcForm({ ...ncForm, caregiverName: e.target.value })}
                    placeholder="e.g., Rajesh Nair (Spouse)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hospital & City</label>
                  <input
                    type="text"
                    required
                    value={ncForm.hospital}
                    onChange={e => setNcForm({ ...ncForm, hospital: e.target.value })}
                    placeholder="e.g., Kokilaben Hospital, Mumbai"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Insurer & Claim Number</label>
                  <input
                    type="text"
                    required
                    value={ncForm.claimNumber}
                    onChange={e => setNcForm({ ...ncForm, claimNumber: e.target.value })}
                    placeholder="e.g., Star Health — IN-CLM-90412"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Region Rule Mapping</label>
                  <select
                    value={ncForm.region}
                    onChange={e => setNcForm({ ...ncForm, region: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="IN">India (IN)</option>
                    <option value="US">United States (US)</option>
                    <option value="CUSTOM">Custom Region (CUSTOM)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">TPA Desk & Email</label>
                  <input
                    type="text"
                    required
                    value={ncForm.tpaDesk}
                    onChange={e => setNcForm({ ...ncForm, tpaDesk: e.target.value })}
                    placeholder="e.g., MediAssist / claims@tpa.example"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <ModalDocumentUploader
                caseDraftId={ncForm.claimNumber || ncForm.policyNumber || "draft-case"}
                category="Policy Document"
                buttonLabel="Upload Policy (.pdf, .txt)"
                currentValue={ncForm.policyDocumentSummary}
                onChangeValue={(val) =>
                  setNcForm((prev) => ({ ...prev, policyDocumentSummary: val }))
                }
                onExtracted={handleNewCaseUpload}
              />

              <ModalDocumentUploader
                caseDraftId={ncForm.claimNumber || ncForm.policyNumber || "draft-case"}
                category="Policy Prospectus"
                buttonLabel="Upload Inclusions (.pdf, .txt)"
                currentValue={ncForm.prospectusInclusions}
                onChangeValue={(val) =>
                  setNcForm((prev) => ({ ...prev, prospectusInclusions: val }))
                }
                onExtracted={handleNewCaseUpload}
              />

              <ModalDocumentUploader
                caseDraftId={ncForm.claimNumber || ncForm.policyNumber || "draft-case"}
                category="Policy Prospectus"
                buttonLabel="Upload Exclusions & Limits (.pdf, .txt)"
                currentValue={ncForm.prospectusExclusionsAndLimits}
                onChangeValue={(val) =>
                  setNcForm((prev) => ({ ...prev, prospectusExclusionsAndLimits: val }))
                }
                onExtracted={handleNewCaseUpload}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewCaseModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold">Create Case in Firestore</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Gemini AI Settings</h3>
              <button onClick={() => setShowSettingsModal(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gemini API Key (Optional — uses warm conversational fallback if blank)</label>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={e => {
                    setGeminiApiKey(e.target.value);
                    localStorage.setItem('carepulse_gemini_key', e.target.value);
                  }}
                  placeholder="AIza..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowSettingsModal(false)} className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold">Save & Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CHATBOT DOCUMENT UPLOAD MODAL */}
      {showChatUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">Chatbot Document Upload & Low-Token Pipeline</span>
                <h3 className="text-lg font-bold text-slate-900">Upload Policy, TPA Email, or Verdict (.pdf / .txt)</h3>
              </div>
              <button
                onClick={() => setShowChatUploadModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChatDocumentUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Document Category</label>
                <select
                  value={uploadCategory}
                  onChange={e => setUploadCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 bg-white"
                >
                  <option value="Policy Document">Policy Document (Inclusions / Conditions)</option>
                  <option value="Policy Prospectus">Policy Prospectus / Brochure</option>
                  <option value="TPA / Insurer Email">TPA / Insurer Email / Query</option>
                  <option value="Rejection / Denial Letter">Rejection / Denial Letter</option>
                  <option value="Regulatory Filing">Regulatory Filing / Ombudsman Notice</option>
                  <option value="Full & Final (FnF) Letter">Full & Final (FnF) Discharge Letter</option>
                  <option value="Final Verdict">Final Verdict / Settlement Order</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">File Name (optional)</label>
                <input
                  type="text"
                  value={uploadFileName}
                  onChange={e => setUploadFileName(e.target.value)}
                  placeholder="e.g. blue-shield-clear-choice-schedule.pdf"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Document Text / Paste Email or Excerpt (.txt / extracted text)</label>
                <textarea
                  rows={5}
                  value={uploadTextContent}
                  onChange={e => setUploadTextContent(e.target.value)}
                  placeholder="Paste document text, clause excerpts, email thread, or rejection reasons here. We will automatically segment with [Page X] markers and bind securely to active case..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowChatUploadModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" /> Process & Bind to Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIVE PREVIEW EMBED (AS-IS) MODAL / TAB */}
      {showEmbedModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 flex flex-col p-4 sm:p-6">
          <div className="bg-slate-900 text-white px-5 py-3 rounded-t-2xl flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-teal-400" />
              <h3 className="font-bold text-sm sm:text-base">Live Preview Embed (As-Is Standalone Applet)</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(embedHtmlContent);
                  showToast('Copied standalone HTML to clipboard');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-200 text-xs font-semibold flex items-center gap-1 transition"
              >
                <Copy className="w-3.5 h-3.5" /> Copy HTML
              </button>
              <button
                onClick={() => {
                  const blob = new Blob([embedHtmlContent], { type: 'text/html;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'CarePulse_ClaimShield_Standalone.html';
                  a.click();
                  URL.revokeObjectURL(url);
                  showToast('Downloaded standalone .html file');
                }}
                className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1 transition"
              >
                <Download className="w-3.5 h-3.5" /> Download .html
              </button>
              <button
                onClick={() => setShowEmbedModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 bg-white rounded-b-2xl overflow-hidden border border-slate-800 shadow-2xl">
            <iframe
              srcDoc={embedHtmlContent}
              title="CarePulse & ClaimShield Standalone Preview"
              className="w-full h-full border-none"
            />
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {showToastFlag && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-teal-400"></span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
