// Staff management (Admin API /staff, owner and super-admins only). Every
// change re-asks the actor's current password. Rank rules are server-side
// (you only see and touch staff strictly below your role; you can only give
// roles below yours and permissions you hold).
import { baseApi } from '../../store/baseApi';
import type { StaffRole } from '../../types/auth';

export const PERMISSION_AREAS = ['providers', 'patients', 'services', 'bookings', 'reports', 'balance', 'commission'] as const;
export type PermissionArea = (typeof PERMISSION_AREAS)[number];
export const ROLE_RANK: Record<StaffRole, number> = { owner: 3, 'super-admin': 2, admin: 1 };

export interface StaffMember {
  _id: string;
  name: string;
  email: string;
  role: StaffRole;
  permissions: string[];
  mfaEnabled: boolean;
  active?: boolean;
  createdAt: string;
  updatedAt: string;
}
type Envelope<T> = { status: string; data: T };

export const staffApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // The list endpoint returns no total (small lists); limit is capped at 100 by the API
    getStaff: build.query<{ items: StaffMember[]; page: number }, { status: 'active' | 'inactive' | 'all' }>({
      query: ({ status }) => ({ url: '/staff', params: { status, limit: 100 } }),
      transformResponse: (res: { status: string; results: number; page: number; data: { staff: StaffMember[] } }) => ({
        items: res.data.staff,
        page: res.page,
      }),
      providesTags: ['Staff'],
    }),
    createStaff: build.mutation<
      { staff: StaffMember },
      {
        name: string;
        email: string;
        password: string;
        passwordConfirm: string;
        role: StaffRole;
        permissions: string[];
        currentPassword: string;
      }
    >({
      query: (body) => ({ url: '/staff', method: 'POST', body }),
      transformResponse: (res: Envelope<{ staff: StaffMember }>) => res.data,
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    updateStaffPermissions: build.mutation<
      { staff: StaffMember },
      { id: string; permissions: string[]; currentPassword: string }
    >({
      query: ({ id, ...body }) => ({ url: `/staff/${id}/permissions`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ staff: StaffMember }>) => res.data,
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    updateStaffRole: build.mutation<{ staff: StaffMember }, { id: string; role: StaffRole; currentPassword: string }>({
      query: ({ id, ...body }) => ({ url: `/staff/${id}/role`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ staff: StaffMember }>) => res.data,
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    deactivateStaff: build.mutation<{ staff: StaffMember }, { id: string; currentPassword: string }>({
      query: ({ id, ...body }) => ({ url: `/staff/${id}/deactivate`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ staff: StaffMember }>) => res.data,
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    reactivateStaff: build.mutation<{ staff: StaffMember }, { id: string; currentPassword: string }>({
      query: ({ id, ...body }) => ({ url: `/staff/${id}/reactivate`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ staff: StaffMember }>) => res.data,
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    resetStaffMfa: build.mutation<{ staff: StaffMember }, { id: string; currentPassword: string }>({
      query: ({ id, ...body }) => ({ url: `/staff/${id}/mfa/reset`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ staff: StaffMember }>) => res.data,
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
  }),
});

export const {
  useGetStaffQuery,
  useCreateStaffMutation,
  useUpdateStaffPermissionsMutation,
  useUpdateStaffRoleMutation,
  useDeactivateStaffMutation,
  useReactivateStaffMutation,
  useResetStaffMfaMutation,
} = staffApi;
