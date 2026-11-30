/**
 * Zero-Trust Input Sanitization and Schema Validation Library
 * Protects against Stored XSS, script injection, HTML attribute injection, and payload bounds overflow.
 */

// Contextual HTML escaping map
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
};

// Dangerous URI schemes
const DANGEROUS_PROTOCOLS = /^(javascript|vbscript|data|livescript):/i;

// Dangerous active injection patterns and event handlers
const DANGEROUS_HTML_PATTERNS = [
  /<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi,
  /<\s*iframe[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi,
  /<\s*object[^>]*>[\s\S]*?<\s*\/\s*object\s*>/gi,
  /<\s*embed[^>]*>[\s\S]*?<\s*\/\s*embed\s*>/gi,
  /<\s*style[^>]*>[\s\S]*?<\s*\/\s*style\s*>/gi,
  /<\s*svg[^>]*>[\s\S]*?<\s*\/\s*svg\s*>/gi,
  /on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,
  /javascript\s*:/gi,
];

/**
 * Sanitizes input text:
 * 1. Strips non-printable ASCII control characters.
 * 2. Purges executable tags and inline event listeners.
 * 3. Strips malicious pseudo-protocols.
 * 4. Contextually escapes HTML symbols.
 * 5. Trims and enforces strict maximum character bounds.
 */
export function sanitizeInput(raw: unknown, maxLength = 1000): string {
  if (typeof raw !== 'string') {
    return '';
  }

  // Strip null bytes and non-printable control characters except standard whitespace
  let cleaned = raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // Strip active injection constructs
  for (const pattern of DANGEROUS_HTML_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  // Strip dangerous scheme handlers
  cleaned = cleaned.replace(DANGEROUS_PROTOCOLS, '');

  // Context-aware HTML entity encoding
  cleaned = cleaned.replace(/[&<>"'/`]/g, (char) => HTML_ENTITIES[char] || char);

  // Normalize excessive inline whitespace
  cleaned = cleaned.replace(/[ \t]+/g, ' ').trim();

  // Enforce boundary constraint
  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim();
  }

  return cleaned;
}

/**
 * Runtime schema validator for Item Reports
 */
export interface ValidatedItemInput {
  name: string;
  description: string;
  category: string;
  location: string;
  date: string;
}

export function validateItemPayload(data: {
  name: unknown;
  description: unknown;
  category: unknown;
  location: unknown;
  date: unknown;
}): ValidatedItemInput {
  const name = sanitizeInput(data.name, 128);
  const description = sanitizeInput(data.description, 1500);
  const category = sanitizeInput(data.category, 64);
  const location = sanitizeInput(data.location, 64);
  const date = sanitizeInput(data.date, 32);

  if (!name || name.length < 2) {
    throw new Error('Item name must be at least 2 characters.');
  }

  if (!description || description.length < 5) {
    throw new Error('Detailed description must be at least 5 characters.');
  }

  if (!category) {
    throw new Error('Item category is required.');
  }

  if (!location) {
    throw new Error('School campus location is required.');
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Valid date in YYYY-MM-DD format is required.');
  }

  return { name, description, category, location, date };
}

/**
 * Runtime schema validator for Item Claims
 */
export interface ValidatedClaimInput {
  studentName: string;
  proofDescription: string;
  distinguishingMarks: string;
  itemDetails: string;
  additionalNotes: string;
}

export function validateClaimPayload(data: {
  studentName: unknown;
  proofDescription: unknown;
  distinguishingMarks: unknown;
  itemDetails: unknown;
  additionalNotes: unknown;
}): ValidatedClaimInput {
  const studentName = sanitizeInput(data.studentName, 128);
  const proofDescription = sanitizeInput(data.proofDescription, 2000);
  const distinguishingMarks = sanitizeInput(data.distinguishingMarks, 1000);
  const itemDetails = sanitizeInput(data.itemDetails, 1000);
  const additionalNotes = sanitizeInput(data.additionalNotes, 1000);

  if (!studentName || studentName.length < 2) {
    throw new Error('Student name must be at least 2 characters.');
  }

  if (!proofDescription || proofDescription.length < 10) {
    throw new Error('Ownership proof description must be at least 10 characters.');
  }

  if (!distinguishingMarks || distinguishingMarks.length < 3) {
    throw new Error('Distinguishing marks must be at least 3 characters.');
  }

  return {
    studentName,
    proofDescription,
    distinguishingMarks,
    itemDetails,
    additionalNotes,
  };
}
