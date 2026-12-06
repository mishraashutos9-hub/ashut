// Phase 0 Security Rules Verification Specification for DriveIQ CRM
// Validates that DRAFT_firestore.rules and firestore.rules enforce all 12 adversarial checks.

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  guardExpression: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  { id: 1, name: 'Unauthenticated read', collection: '/users/{userId}', operation: 'get', expected: 'PERMISSION_DENIED', guardExpression: 'isVerifiedUser()' },
  { id: 2, name: 'Unverified email write', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'request.auth.token.email_verified == true' },
  { id: 3, name: 'Cross-user path write', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'isOwner(userId)' },
  { id: 4, name: 'UID spoofing in body', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'data.uid == request.auth.uid' },
  { id: 5, name: 'Email spoofing in body', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'data.email == request.auth.token.email' },
  { id: 6, name: 'Shadow field injection', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'data.keys().hasOnly([...])' },
  { id: 7, name: 'Timestamp forgery', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'incoming().createdAt == request.time' },
  { id: 8, name: 'Invalid role enum', collection: '/users/{userId}', operation: 'update', expected: 'PERMISSION_DENIED', guardExpression: 'data.selectedRole in [...]' },
  { id: 9, name: 'Oversized ID poisoning', collection: '/users/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'isValidId(userId)' },
  { id: 10, name: 'Immutable field tampering', collection: '/users/{userId}', operation: 'update', expected: 'PERMISSION_DENIED', guardExpression: 'incoming().createdAt == existing().createdAt' },
  { id: 11, name: 'Non-admin /admins write', collection: '/admins/{userId}', operation: 'create', expected: 'PERMISSION_DENIED', guardExpression: 'isAdmin()' },
  { id: 12, name: 'Blanket collection list scraping', collection: '/users', operation: 'list', expected: 'PERMISSION_DENIED', guardExpression: 'resource.data.uid == request.auth.uid || isAdmin()' },
];
