export type UserRole = 'citizen' | 'official' | 'admin';

export type ComplaintCategory =
  | 'Roads'
  | 'Water Supply'
  | 'Sanitation'
  | 'Drainage'
  | 'Streetlights'
  | 'Other';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Roads',
  'Water Supply',
  'Sanitation',
  'Drainage',
  'Streetlights',
  'Other',
];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Under Review',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = [
  'Low',
  'Medium',
  'High',
  'Urgent',
];

export const ALLOWED_STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  Submitted: ['Under Review', 'In Progress', 'Rejected'],
  'Under Review': ['In Progress', 'Resolved', 'Rejected'],
  'In Progress': ['Resolved', 'Rejected'],
  Resolved: [],
  Rejected: [],
};

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  village: string | null;
  ward_number: string | null;
  address: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Complaint {
  id: string;
  reference_id: string;
  citizen_id: string;
  assigned_official_id: string | null;
  title: string;
  description: string;
  category: ComplaintCategory;
  village: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  image_paths: string[];
  resolution_image_paths: string[];
  resolution_notes: string | null;
  resolved_at: string | null;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  created_at: string;
  updated_at: string;
  citizen?: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone' | 'village'> | null;
  assigned_official?: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone'> | null;
}

export interface ComplaintUpdate {
  id: string;
  complaint_id: string;
  actor_id: string;
  previous_status: ComplaintStatus | null;
  new_status: ComplaintStatus;
  remarks: string | null;
  created_at: string;
  actor?: Pick<Profile, 'id' | 'full_name' | 'role'> | null;
}

export interface OfficialAssignment {
  id: string;
  complaint_id: string;
  official_id: string;
  assigned_by: string;
  notes: string | null;
  is_active: boolean;
  assigned_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  complaint_id: string | null;
  title: string;
  message: string;
  type: 'info' | 'status_update' | 'assignment' | 'resolved' | 'alert';
  is_read: boolean;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  complaint_id: string;
  citizen_id: string;
  rating: number;
  comment: string | null;
  is_unsatisfactory: boolean;
  created_at: string;
}
