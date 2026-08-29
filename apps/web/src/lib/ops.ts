import type { ApprovalPriority, ApprovalRequest, ApprovalType, AppNotification, NotificationType } from '@abutwins/types';

export function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function makeApproval(params: {
  type: ApprovalType;
  subject: string;
  description: string;
  entityType: string;
  entityId?: string;
  entityRef?: string;
  requestedByUserName: string;
  assignedToUserName?: string;
  priority?: ApprovalPriority;
}): ApprovalRequest {
  return {
    id: newId('apr'),
    referenceNumber: `APR-${Date.now()}`,
    organizationId: 'org-abutwins-01',
    type: params.type,
    status: 'PENDING',
    priority: params.priority || 'MEDIUM',
    entityType: params.entityType,
    entityId: params.entityId,
    entityRef: params.entityRef,
    subject: params.subject,
    description: params.description,
    requestedByUserName: params.requestedByUserName,
    assignedToUserName: params.assignedToUserName,
    requestedAt: new Date().toISOString(),
  };
}

export function makeNotification(params: {
  type: NotificationType;
  title: string;
  body: string;
  icon: string;
  href?: string;
}): AppNotification {
  return {
    id: newId('ntf'),
    type: params.type,
    title: params.title,
    body: params.body,
    icon: params.icon,
    href: params.href,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
}
