/** TanStack Query keys for the provider area; invalidate `providerKeys.all` on logout. */
export const providerKeys = {
  all: ['provider'],
  profile: () => ['provider', 'profile'],
  professions: () => ['provider', 'professions'],
  requirements: () => ['provider', 'requirements'],
  application: () => ['provider', 'application'],
  assessments: () => ['provider', 'assessments'],
  services: () => ['provider', 'services'],
  categories: () => ['provider', 'categories'],
  requests: () => ['provider', 'requests'],
  request: (id) => ['provider', 'requests', id],
};
