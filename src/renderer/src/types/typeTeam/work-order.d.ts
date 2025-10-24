export interface WorkOrderItem {
  ao_id: string | number;
  ao_title: string;
  ao_status: 'pending' | 'processing' | 'resolved' | 'closed' | string;
  ao_description: string;
  ao_priority: string;
  ao_assignee_name: string;
  ao_category: string;
  ao_creator_name: string;
  ao_tags: string[];
  ao_assignee?: number | string;
}