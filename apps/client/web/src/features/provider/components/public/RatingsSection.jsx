'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { EmptyState } from '../common/EmptyState';
import { useProviderReviews } from '@/features/providers/hooks/useProviders';
import { cn } from '@/lib/utils/cn';

const PAGE_SIZE = 5;

/**
 * Displays paginated real reviews and ratings for a provider.
 * Data comes from GET /api/providers/:id/reviews endpoint.
 * No mock data - only displays reviews actually in the database.
 */
export function RatingsSection({ providerId }) {
  const t = useTranslations('patient.serviceDetail');
  const [page, setPage] = useState(1);

  const reviewsQuery = useProviderReviews(providerId, {
    page,
    limit: PAGE_SIZE,
  });

  const reviews = reviewsQuery.data?.reviews ?? [];
  const ratingAvg = reviewsQuery.data?.ratingAvg ?? 0;
  const ratingCount = reviewsQuery.data?.ratingCount ?? 0;
  const total = reviewsQuery.data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (reviewsQuery.isLoading) {
    return (
      <section className="rounded-2xl border p-6" style={{ borderColor: 'var(--border)' }}>
        <div className="space-y-4">
          <div className="h-20 w-full animate-pulse rounded bg-line/40" />
          <div className="h-32 w-full animate-pulse rounded bg-line/40" />
        </div>
      </section>
    );
  }

  if (reviewsQuery.isError) {
    return (
      <Alert tone="error" title="Could not load reviews">
        <Button variant="secondary" size="sm" onClick={() => reviewsQuery.refetch()}>
          Try again
        </Button>
      </Alert>
    );
  }

  return (
    <section className="rounded-2xl border p-6" style={{ borderColor: 'var(--border)' }}>
      {/* Header with rating summary */}
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
            Provider Reviews
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Feedback from verified patients
          </p>
        </div>

        {/* Rating average display */}
        {ratingCount > 0 ? (
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      'size-5',
                      i < Math.round(ratingAvg)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-line/40'
                    )}
                    strokeWidth={1.75}
                  />
                ))}
              </div>
              <div>
                <p className="text-xl font-bold" style={{ color: 'var(--text)' }}>
                  {ratingAvg.toFixed(1)}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {ratingCount} review{ratingCount !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* Reviews list or empty state */}
      {reviews.length === 0 ? (
        <EmptyState
          title={t('noRatingYet')}
          description="No patient reviews yet. This provider's first review will appear here."
        />
      ) : (
        <>
          <div className="space-y-4">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-lg border p-4"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  {/* Stars */}
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'size-4',
                          i < (review.rating || 0)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-line/40'
                        )}
                        strokeWidth={2}
                      />
                    ))}
                  </div>
                  {/* Date */}
                  <time
                    className="text-xs"
                    style={{ color: 'var(--text-muted)' }}
                    dateTime={review.createdAt}
                  >
                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                  </time>
                </div>

                {/* Comment - no PII shown */}
                {review.comment ? (
                  <p
                    className="text-sm leading-6"
                    style={{ color: 'var(--text)' }}
                  >
                    {review.comment}
                  </p>
                ) : null}
              </article>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 ? (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Page {page} of {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
