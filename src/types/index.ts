export type UserRole = 'ADMIN' | 'STUDENT' | 'TEACHER';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  active: boolean;
}

export type ItemType = 'LOST' | 'FOUND';

export type ItemStatus = 'AVAILABLE' | 'PENDING' | 'CLAIMED' | 'RETURNED';

export type SchoolLocation =
  | 'Classroom Block A'
  | 'Classroom Block B'
  | 'Classroom Block C'
  | 'Library'
  | 'Science Labs'
  | 'Computer Labs'
  | 'Main Reception'
  | 'School Bus Yard'
  | 'Sports Ground'
  | 'Cafeteria';

export type ItemCategory =
  | 'Books & Notebooks'
  | 'Bags & Backpacks'
  | 'Water Bottles & Lunchboxes'
  | 'Electronics'
  | 'Accessories'
  | 'Sports Equipment'
  | 'Clothing & Jackets'
  | 'Other';

export interface LostFoundItem {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  location: SchoolLocation;
  date: string;
  type: ItemType;
  status: ItemStatus;
  imageUri?: string;
  sketchUri?: string;
  reportedByUid: string;
  reportedByEmail: string;
  reportedByRole: UserRole;
  createdAt: string;
  updatedAt: string;
  qrCodeId: string;
  hasPhysicalLabel?: boolean;
  labelPrintedAt?: string;
}

export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ItemClaim {
  id: string;
  itemId: string;
  itemName?: string;
  itemCategory?: ItemCategory;
  itemLocation?: SchoolLocation;
  studentUid: string;
  studentName: string;
  studentEmail: string;
  proofDescription: string;
  distinguishingMarks: string;
  itemDetails: string;
  additionalNotes?: string;
  status: ClaimStatus;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  role: UserRole;
  action:
    | 'USER_LOGIN'
    | 'USER_LOGOUT'
    | 'ITEM_CREATED'
    | 'ITEM_UPDATED'
    | 'ITEM_DELETED'
    | 'CLAIM_CREATED'
    | 'CLAIM_APPROVED'
    | 'CLAIM_REJECTED'
    | 'QR_LOOKUP'
    | 'PERMISSION_FAILURE'
    | 'SETTINGS_UPDATED'
    | 'ANNOUNCEMENT_CREATED'
    | 'ANNOUNCEMENT_UPDATED'
    | 'ANNOUNCEMENT_PUBLISHED'
    | 'ANNOUNCEMENT_UNPUBLISHED'
    | 'ANNOUNCEMENT_DELETED'
    | 'ANNOUNCEMENT_SCHEDULED'
    | 'FEEDBACK_SUBMITTED'
    | 'FEEDBACK_STATUS_UPDATED';
  recordId?: string;
  result: 'SUCCESS' | 'FAILURE';
  details?: string;
}

export type FeedbackType = 'BUG' | 'SUGGESTION' | 'INQUIRY';
export type FeedbackStatus = 'NEW' | 'IN_REVIEW' | 'RESOLVED';
export type FeedbackPriority = 'LOW' | 'NORMAL' | 'URGENT';

export interface UserFeedback {
  id: string;
  type: FeedbackType;
  title: string;
  category: string;
  description: string;
  priority: FeedbackPriority;
  userEmail: string;
  userUid: string;
  userRole: UserRole;
  status: FeedbackStatus;
  deviceInfo?: string;
  createdAt: string;
  resolvedAt?: string;
  adminNotes?: string;
}

export type AnnouncementPriority = 'NORMAL' | 'IMPORTANT' | 'URGENT';
export type AnnouncementAudience = 'EVERYONE' | 'STUDENTS' | 'TEACHERS' | 'ADMINS';

export interface SchoolAnnouncement {
  id: string;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  audience: AnnouncementAudience;
  createdBy: string;
  createdByEmail: string;
  createdAt: string;
  publishedAt: string | null;
  scheduledFor: string | null;
  expiresAt: string | null;
  isPublished: boolean;
  isDeleted: boolean;
  attachmentUrl?: string;
  attachmentName?: string;
}

export interface AnnouncementRead {
  id: string;
  announcementId: string;
  userId: string;
  userEmail: string;
  userRole: UserRole;
  readAt: string;
}

export interface AppSettings {
  allowStudentRegistration: boolean;
  maintenanceMode: boolean;
  autoArchiveDays: number;
  contactOfficeEmail: string;
  contactOfficePhone: string;
  updatedAt: string;
}
