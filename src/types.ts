export interface User {
  username: string;
  companyName: string;
  companySector: string;
  officialMail: string;
  registrationMail: string;
}

export interface LeakItem {
  id: string;
  fileName: string;
  fileType: string;
  leakType: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  timestamp: string;
  status: 'Unresolved' | 'Muted' | 'Resolved';
  contentSnippet: string;
  action_rec?: string;
  summary?: string;
}
