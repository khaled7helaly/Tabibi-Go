import { ApiError, apiRequest } from '@/lib/api/client';

function invalidResponse() {
  throw new ApiError({
    status: 200,
    code: 'INVALID_RESPONSE',
    message: 'The Client API returned an unexpected response.',
  });
}

export async function getLandingCategories({ signal } = {}) {
  const response = await apiRequest('/services/categories', { signal });
  if (!response?.success || !Array.isArray(response.data)) invalidResponse();

  return response.data
    .filter((category) => category?._id && category.name)
    .map((category) => ({ id: String(category._id), name: category.name }));
}

export async function getTopRatedProviders({ signal } = {}) {
  const response = await apiRequest('/providers/public?page=1&limit=4&ratedOnly=true', { signal });
  if (!response?.success || !Array.isArray(response.data?.providers)) invalidResponse();

  return response.data.providers
    .filter((provider) => provider?._id && provider.fullName)
    .map((provider) => ({
      id: String(provider._id),
      fullName: provider.fullName,
      photoUrl: provider.photoUrl ?? null,
      yearsOfExperience: provider.yearsOfExperience ?? 0,
      ratingAvg: provider.ratingAvg ?? 0,
      ratingCount: provider.ratingCount ?? 0,
      profession: provider.professionId && typeof provider.professionId === 'object'
        ? provider.professionId.name ?? ''
        : '',
    }));
}

export async function discoverLandingServices({ search, city, categoryId, signal } = {}) {
  const params = new URLSearchParams({ page: '1', limit: '8' });
  if (search?.trim()) params.set('search', search.trim());
  if (city?.trim()) params.set('city', city.trim());
  if (categoryId) params.set('categoryId', categoryId);

  const response = await apiRequest(`/services/discover?${params.toString()}`, { signal });
  if (!response?.success || !Array.isArray(response.data)) invalidResponse();

  return response.data
    .filter((service) => service?._id && service.title)
    .map((service) => {
      const provider = service.providerId && typeof service.providerId === 'object'
        ? service.providerId
        : null;
      const serviceProfession = service.professionId && typeof service.professionId === 'object'
        ? service.professionId.name ?? null
        : null;
      const providerProfession = provider?.professionId && typeof provider.professionId === 'object'
        ? provider.professionId.name ?? null
        : null;

      return {
        id: String(service._id),
        title: service.title,
        description: service.description ?? '',
        price: service.price ?? null,
        currency: service.currency ?? 'EGP',
        durationMinutes: service.durationMinutes ?? null,
        serviceAreas: Array.isArray(service.serviceAreas) ? service.serviceAreas : [],
        provider: provider?._id && provider.fullName
          ? {
              id: String(provider._id),
              fullName: provider.fullName,
              profession: serviceProfession ?? providerProfession ?? '',
              ratingAvg: provider.ratingAvg ?? 0,
              ratingCount: provider.ratingCount ?? 0,
            }
          : null,
      };
    });
}
