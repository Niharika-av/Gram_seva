import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  ComplaintUpdate,
  FeedbackItem,
  NotificationItem,
  Profile,
  UserRole,
} from '../types/database';

export interface CreateComplaintInput {
  citizenId: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  village: string;
  location?: string;
  latitude?: number | null;
  longitude?: number | null;
  priority?: ComplaintPriority;
  files: File[];
}

export interface ComplaintFilterOptions {
  search?: string;
  status?: ComplaintStatus | 'All';
  category?: ComplaintCategory | 'All';
  village?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFiles(files: File[]): string | null {
  if (files.length > 4) {
    return 'You can upload up to 4 images per complaint.';
  }
  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return `Unsupported file type "${file.name}". Only JPG, PNG, and WEBP are allowed.`;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `File "${file.name}" exceeds the 5 MB limit.`;
    }
  }
  return null;
}

export async function uploadImagesToBucket(
  bucket: 'complaint-images' | 'resolution-images',
  folderPrefix: string,
  files: File[]
): Promise<string[]> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }
  const validationError = validateImageFiles(files);
  if (validationError) {
    throw new Error(validationError);
  }

  const uploadedPaths: string[] = [];
  for (const file of files) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const uniqueName = `${crypto.randomUUID()}.${ext}`;
    const storagePath = `${folderPrefix}/${uniqueName}`;

    const { error } = await supabase.storage.from(bucket).upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

    if (error) {
      throw new Error(`Failed to upload "${file.name}": ${error.message}`);
    }
    uploadedPaths.push(storagePath);
  }

  return uploadedPaths;
}

export async function createComplaint(input: CreateComplaintInput): Promise<Complaint> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  let imagePaths: string[] = [];
  if (input.files.length > 0) {
    imagePaths = await uploadImagesToBucket('complaint-images', input.citizenId, input.files);
  }

  const { data, error } = await supabase
    .from('complaints')
    .insert({
      citizen_id: input.citizenId,
      reference_id: 'PENDING', // Overwritten safely by DB trigger
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      village: input.village.trim(),
      location: input.location?.trim() || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      priority: input.priority ?? 'Medium',
      image_paths: imagePaths,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Complaint;
}

export async function fetchComplaints(
  filters: ComplaintFilterOptions = {}
): Promise<{ items: Complaint[]; total: number }> {
  if (!isSupabaseConfigured) {
    return { items: [], total: 0 };
  }

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('complaints')
    .select(
      `
      *,
      citizen:profiles!complaints_citizen_id_fkey(id, full_name, email, phone, village),
      assigned_official:profiles!complaints_assigned_official_id_fkey(id, full_name, email, phone)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (filters.status && filters.status !== 'All') {
    query = query.eq('status', filters.status);
  }
  if (filters.category && filters.category !== 'All') {
    query = query.eq('category', filters.category);
  }
  if (filters.village && filters.village.trim()) {
    query = query.ilike('village', `%${filters.village.trim()}%`);
  }
  if (filters.dateFrom) {
    query = query.gte('created_at', filters.dateFrom);
  }
  if (filters.dateTo) {
    query = query.lte('created_at', `${filters.dateTo}T23:59:59.999Z`);
  }
  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim();
    query = query.or(
      `reference_id.ilike.%${term}%,title.ilike.%${term}%,village.ilike.%${term}%,description.ilike.%${term}%`
    );
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error(error.message);
  }

  return {
    items: (data ?? []) as Complaint[],
    total: count ?? 0,
  };
}

export async function fetchComplaintById(id: string): Promise<Complaint | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('complaints')
    .select(
      `
      *,
      citizen:profiles!complaints_citizen_id_fkey(id, full_name, email, phone, village),
      assigned_official:profiles!complaints_assigned_official_id_fkey(id, full_name, email, phone)
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return data as Complaint | null;
}

export async function fetchComplaintByReferenceId(referenceId: string): Promise<Complaint | null> {
  if (!isSupabaseConfigured) return null;
  const cleanRef = referenceId.trim().toUpperCase();
  const { data, error } = await supabase
    .from('complaints')
    .select(
      `
      *,
      citizen:profiles!complaints_citizen_id_fkey(id, full_name, email, phone, village),
      assigned_official:profiles!complaints_assigned_official_id_fkey(id, full_name, email, phone)
    `
    )
    .eq('reference_id', cleanRef)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return data as Complaint | null;
}

export async function fetchComplaintUpdates(complaintId: string): Promise<ComplaintUpdate[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('complaint_updates')
    .select(
      `
      *,
      actor:profiles!complaint_updates_actor_id_fkey(id, full_name, role)
    `
    )
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as ComplaintUpdate[];
}

export async function assignOfficialToComplaint(
  complaintId: string,
  officialId: string,
  notes?: string
): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('assign_complaint_official_secure', {
    p_complaint_id: complaintId,
    p_official_id: officialId,
    p_notes: notes || null,
  });
  if (error) throw new Error(error.message);
}

export async function updateComplaintStatusSecure(params: {
  complaintId: string;
  newStatus: ComplaintStatus;
  remarks?: string;
  resolutionNotes?: string;
  resolutionFiles?: File[];
}): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  let resolutionPaths: string[] | null = null;
  if (params.resolutionFiles && params.resolutionFiles.length > 0) {
    resolutionPaths = await uploadImagesToBucket(
      'resolution-images',
      params.complaintId,
      params.resolutionFiles
    );
  }

  const { error } = await supabase.rpc('update_complaint_status_secure', {
    p_complaint_id: params.complaintId,
    p_new_status: params.newStatus,
    p_remarks: params.remarks || null,
    p_resolution_notes: params.resolutionNotes || null,
    p_resolution_images: resolutionPaths,
  });

  if (error) throw new Error(error.message);
}

export async function fetchNotifications(userId: string): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return (data ?? []) as NotificationItem[];
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw new Error(error.message);
}

export async function fetchFeedbackForComplaint(complaintId: string): Promise<FeedbackItem | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('feedback')
    .select('*')
    .eq('complaint_id', complaintId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as FeedbackItem | null;
}

export async function submitComplaintFeedback(input: {
  complaintId: string;
  citizenId: string;
  rating: number;
  comment?: string;
  isUnsatisfactory?: boolean;
}): Promise<FeedbackItem> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('feedback')
    .insert({
      complaint_id: input.complaintId,
      citizen_id: input.citizenId,
      rating: input.rating,
      comment: input.comment?.trim() || null,
      is_unsatisfactory: Boolean(input.isUnsatisfactory),
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as FeedbackItem;
}

export async function fetchProfilesByRole(role?: UserRole): Promise<Profile[]> {
  if (!isSupabaseConfigured) return [];
  let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (role) {
    query = query.eq('role', role);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Profile[];
}

export async function promoteUserRoleSecure(targetUserId: string, newRole: UserRole): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('promote_user_role', {
    target_user_id: targetUserId,
    new_role: newRole,
  });
  if (error) throw new Error(error.message);
}

export async function updateOwnProfile(
  userId: string,
  updates: { full_name: string; phone?: string; village?: string; ward_number?: string; address?: string }
): Promise<Profile> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.full_name.trim(),
      phone: updates.phone?.trim() || null,
      village: updates.village?.trim() || null,
      ward_number: updates.ward_number?.trim() || null,
      address: updates.address?.trim() || null,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Profile;
}
