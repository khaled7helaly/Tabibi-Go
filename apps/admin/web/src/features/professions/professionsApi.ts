// Professions reference data (Admin API /professions). Any staff reads;
// owner/super-admin create and edit. A new profession is a new row (the code
// never changes); deactivating only hides it from new sign-ups.
import { baseApi } from '../../store/baseApi';
import type { Profession } from '../providers/providersApi';

type Envelope<T> = { status: string; data: T };

export const professionsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProfessionsManage: build.query<Profession[], { active: 'true' | 'false' | 'all' }>({
      query: ({ active }) => ({ url: '/professions', params: { active } }),
      transformResponse: (res: { status: string; results: number; total: number; data: { professions: Profession[] } }) =>
        res.data.professions,
      providesTags: [{ type: 'Profession', id: 'LIST' }],
    }),
    createProfession: build.mutation<
      { profession: Profession },
      { code: string; nameAr: string; nameEn: string; requiredDocumentTypes: string[] }
    >({
      query: (body) => ({ url: '/professions', method: 'POST', body }),
      transformResponse: (res: Envelope<{ profession: Profession }>) => res.data,
      invalidatesTags: [{ type: 'Profession', id: 'LIST' }, 'AuditLog'],
    }),
    updateProfession: build.mutation<
      { profession: Profession },
      { id: string; changes: Partial<{ nameAr: string; nameEn: string; requiredDocumentTypes: string[]; isActive: boolean }> }
    >({
      query: ({ id, changes }) => ({ url: `/professions/${id}`, method: 'PATCH', body: changes }),
      transformResponse: (res: Envelope<{ profession: Profession }>) => res.data,
      invalidatesTags: [{ type: 'Profession', id: 'LIST' }, 'AuditLog'],
    }),
  }),
});

export const { useGetProfessionsManageQuery, useCreateProfessionMutation, useUpdateProfessionMutation } = professionsApi;
