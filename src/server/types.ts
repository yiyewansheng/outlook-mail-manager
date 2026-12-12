export interface GroupRecord {
  id: number;
  name: string;
  description: string;
  color: string;
  proxy_url: string;
  fallback_proxy_url_1: string;
  fallback_proxy_url_2: string;
  is_system: number;
  parent_id: number | null;
  level: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TagRecord {
  id: number;
  name: string;
  color: string;
  created_at: string;
}

export interface AccountRecord {
  id: number;
  email: string;
  password: string;
  client_id: string;
  refresh_token: string;
  group_id: number;
  remark: string;
  status: string;
  account_type: 'outlook' | 'imap';
  provider: string;
  imap_host: string;
  imap_port: number;
  imap_password: string;
  authorization_type: string;
  graph_token_scope: string;
  forward_enabled: boolean;
  proxy_url: string;
  fallback_proxy_url_1: string;
  fallback_proxy_url_2: string;
  sort_order: number | null;
  manual_order: number;
  last_refresh_at: string | null;
  last_refresh_success_at: string | null;
  refresh_token_updated_at: string | null;
  refresh_token_expires_at: string | null;
  last_refresh_status: string | null;
  last_refresh_error: string | null;
  last_refresh_token_rotated: boolean | null;
  aliases: string[];
  tag_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface TempEmailRecord {
  id: number;
  email: string;
  provider: string;
  channel_id: number | null;
  password?: string;
  token?: string;
  domain?: string;
  status: string;
  remark: string;
  tag_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface CloudflareChannelRecord {
  id: number;
  name: string;
  worker_domain: string;
  email_domains: string;
  admin_password: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailShareRecord {
  id: number;
  token: string;
  account_id: number;
  account_email: string;
  folder: string;
  access_code: string;
  has_access_code: boolean;
  allow_actions: boolean;
  max_emails: number;
  subject_filter: string;
  sender_filter: string;
  status: 'active' | 'cancelled' | 'expired';
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRecord {
  project_key: string;
  name: string;
  description: string;
  group_ids: number[];
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface ProjectAccountRecord {
  project_key: string;
  account_id: number;
  email: string;
  state: 'available' | 'claimed' | 'succeeded' | 'failed' | 'removed';
  claimed_by: string;
  claimed_at: string | null;
  completed_at: string | null;
  note: string;
  updated_at: string;
}

export interface OutlookUploadAccountRecord {
  id: number;
  email: string;
  password: string;
  client_id: string;
  refresh_token: string;
  source: string;
  remark: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface RefreshLogRecord {
  id: number;
  account_id: number;
  account_email: string;
  refresh_type: string;
  status: 'success' | 'failed';
  error_message: string;
  token_rotated: boolean;
  created_at: string;
}

export interface ForwardingLogRecord {
  id: number;
  account_id: number;
  account_email: string;
  channel_type: string;
  subject: string;
  status: 'success' | 'failed';
  error_message: string;
  created_at: string;
}

export interface NotificationChannelRecord {
  id: number;
  name: string;
  channel_type: string;
  enabled: boolean;
  config: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface ForwardingPolicyRecord {
  id: number;
  name: string;
  enabled: boolean;
  source_type: string;
  source_ids: number[];
  channel_ids: number[];
  keywords: string;
  include_junk: boolean;
  created_at: string;
  updated_at: string;
}

export interface ICloudAccountRecord {
  id: number;
  apple_id: string;
  password: string;
  status: string;
  remark: string;
  aliases: Array<{
    anonymousId: string;
    hme: string;
    label: string;
    note: string;
    isActive: boolean;
    createTimestamp: number;
  }>;
  created_at: string;
  updated_at: string;
}

export interface EmailMessageItem {
  id: string;
  subject: string;
  from: string;
  to: string;
  cc?: string;
  date: string;
  is_read: boolean;
  has_attachments: boolean;
  body_preview: string;
  folder?: string;
  body_html?: string;
  body_text?: string;
  attachments?: Array<{
    id: string;
    name: string;
    content_type: string;
    size: number;
    is_inline?: boolean;
    content_bytes?: string;
  }>;
}

export interface StoreState {
  nextIds: {
    group: number;
    account: number;
    tag: number;
    tempEmail: number;
    cloudflareChannel: number;
    emailShare: number;
    uploadAccount: number;
    refreshLog: number;
    forwardingLog: number;
    notificationChannel: number;
    forwardingPolicy: number;
    icloudAccount: number;
  };
  settings: Record<string, string>;
  groups: GroupRecord[];
  tags: TagRecord[];
  accounts: AccountRecord[];
  tempEmails: TempEmailRecord[];
  cloudflareChannels: CloudflareChannelRecord[];
  emailShares: EmailShareRecord[];
  projects: ProjectRecord[];
  projectAccounts: ProjectAccountRecord[];
  uploadAccounts: OutlookUploadAccountRecord[];
  refreshLogs: RefreshLogRecord[];
  forwardingLogs: ForwardingLogRecord[];
  notificationChannels: NotificationChannelRecord[];
  forwardingPolicies: ForwardingPolicyRecord[];
  icloudAccounts: ICloudAccountRecord[];
}
