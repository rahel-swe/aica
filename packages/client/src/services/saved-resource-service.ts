import apiClient from '@/lib/api-client';
import type { PathwaysListResponse } from '@contracts/shared/types/pathway-domain-types';

const endpoint = '/api/saved-resources';

export async function setPathwaySaved(resourceId: string, saved: boolean) {
  if (saved) {
    await apiClient.post(endpoint, { resourceType: 'pathway', resourceId });
  } else {
    await apiClient.delete(`${endpoint}/${resourceId}`);
  }
}

type SavedResource = { resourceId: string | { _id: string } | null };

export async function getSavedIds() {
  const response = await apiClient.get<{ data: SavedResource[] }>(endpoint);
  return response.data.data.flatMap(({ resourceId }) =>
    resourceId
      ? [typeof resourceId === 'string' ? resourceId : resourceId._id]
      : []
  );
}

export async function getSavedPathways(cursor: string | null) {
  const response = await apiClient.get<PathwaysListResponse>(
    `${endpoint}/pathways`,
    {
      params: { cursor, limit: 12 },
    }
  );
  return response.data;
}
