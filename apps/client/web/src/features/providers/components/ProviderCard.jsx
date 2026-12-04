'use client';

import { ArrowLeft, ArrowRight, MapPin, Calendar, Check } from 'lucide-react';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';

/**
 * Compact provider card matching the reference design.
 * Desktop: 76px × 76px image, 400px max width, compact auto height (~150-176px).
 * Mobile: 64px × 64px image, 100% width.
 * 
 * Uses real data from backend provider endpoints only - no mock data.
 * photoUrl comes from the ProviderProfile database field (R2 / public URL);
 * initials are shown only as fallback. Includes staggered entrance animation.
 */
export function ProviderCard({ provider, locale, index = 0 }) {
  const [imageError, setImageError] = useState(false);
  const ArrowIcon = locale === 'ar' ? ArrowLeft : ArrowRight;

  // Get display name from API response
  const displayName = provider.fullName || 'Provider';

  // Get profession label from title object
  const professionLabel = provider.title
    ? locale === 'ar' ? provider.title.nameAr : provider.title.nameEn
    : 'Healthcare Professional';

  // Get first coverage governorate for display
  const firstGovernorate = provider.coverage?.[0] || '';

  // Get rating info - real data from database
  const averageRating = provider.ratingAvg ?? 0;
  const yearsExperience = provider.yearsOfExperience ?? 0;

  // Profile photo with fallback to initials
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <article
      className="card-container"
      style={{
        animation: `slideInUp 0.5s ease-out ${index * 0.08}s both`,
      }}
    >
      <Link
        href={`/providers/${provider.id}`}
        className="card-link"
      >
        <div className="card-wrapper">
          {/* Left: Profile Image Container */}
          <div className="image-container">
            {!imageError && provider.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={provider.photoUrl}
                alt={displayName}
                onError={() => setImageError(true)}
                className="provider-image"
                loading="lazy"
              />
            ) : (
              <div className="image-fallback">
                {initials}
              </div>
            )}
          </div>

          {/* Right: Content Container */}
          <div className="content-container">
            {/* Top Row: Name + Rating Badge */}
            <div className="top-row">
              {/* Name with Verification */}
              <div className="name-section">
                <h3 className="provider-name">
                  {displayName}
                </h3>
                {provider.generallyVerified && (
                  <span className="verified-badge">
                    <Check size={11} strokeWidth={3.5} />
                    {locale === 'ar' ? 'موثّق' : 'Verified'}
                  </span>
                )}
              </div>

              {/* Rating Badge — only the real rating, never invented */}
              {averageRating > 0 && (
                <div className="rating-badge">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="#FFC107"
                  >
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                  </svg>
                  <span className="rating-value">
                    {averageRating.toFixed(1)}
                  </span>
                </div>
              )}
            </div>

            {/* Middle: Specialty */}
            <p className="specialty-text">
              {professionLabel}
            </p>

            {/* Bottom: Experience and Location */}
            <div className="bottom-row">
              {/* Experience */}
              {yearsExperience > 0 && (
                <div className="info-section">
                  <Calendar size={12} className="info-icon" />
                  <span className="info-text">
                    {locale === 'ar'
                      ? `${yearsExperience} سنة`
                      : `${yearsExperience} yr${yearsExperience !== 1 ? 's' : ''}`}
                  </span>
                </div>
              )}

              {/* Divider */}
              {yearsExperience > 0 && firstGovernorate && (
                <div className="divider" />
              )}

              {/* Location */}
              {firstGovernorate && (
                <div className="info-section">
                  <MapPin size={12} className="info-icon" />
                  <span className="info-text">
                    {firstGovernorate}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Arrow Button */}
          <div className="arrow-button">
            <ArrowIcon size={16} />
          </div>
        </div>
      </Link>

      <style jsx>{`
        .card-container {
          width: 100%;
          max-width: 400px;
          animation-fill-mode: both;
        }

        .card-link {
          display: block;
          width: 100%;
          text-decoration: none;
          overflow: hidden;
        }

        .card-wrapper {
          width: 100%;
          padding: 16px;
          box-sizing: border-box;
          background-color: #FFFFFF;
          border: 1px solid #E5EEF0;
          border-radius: 20px;
          box-shadow: 0 4px 16px rgba(20, 65, 75, 0.08);
          display: flex;
          gap: 12px;
          align-items: center;
          overflow: hidden;
          transition: all 0.3s ease;
        }

        .card-link:hover .card-wrapper {
          box-shadow: 0 6px 24px rgba(20, 65, 75, 0.12);
          transform: translateY(-2px);
        }

        /* Profile Image Container */
        .image-container {
          flex-shrink: 0;
          width: 76px;
          min-width: 76px;
          max-width: 76px;
          height: 76px;
          border-radius: 50%;
          overflow: hidden;
          position: relative;
        }

        .provider-image {
          width: 76px;
          height: 76px;
          object-fit: cover;
          object-position: center;
          display: block;
        }

        .image-fallback {
          width: 76px;
          height: 76px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          font-weight: 600;
          background-color: #F0F6F8;
          color: #14414B;
        }

        /* Content Container */
        .content-container {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-width: 0;
          gap: 4px;
        }

        /* Top Row: Name + Rating */
        .top-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
          min-width: 0;
        }

        /* Name Section */
        .name-section {
          display: flex;
          align-items: center;
          gap: 4px;
          min-width: 0;
          flex: 1;
        }

        .provider-name {
          font-size: 16px;
          font-weight: 700;
          line-height: 22px;
          margin: 0;
          color: #1F2937;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }

        /* Verified pill badge */
        .verified-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          padding: 2px 8px;
          border-radius: 20px;
          background-color: #E8F5F3;
          border: 1px solid #B2DFD8;
          font-size: 11px;
          font-weight: 600;
          line-height: 16px;
          color: #007B6E;
          white-space: nowrap;
        }

        /* Rating Badge */
        .rating-badge {
          padding: 5px 10px;
          border-radius: 20px;
          background-color: #FFF9E6;
          border: 1px solid #FFE082;
          display: flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
          white-space: nowrap;
        }

        .rating-value {
          font-size: 13px;
          font-weight: 600;
          line-height: 18px;
          color: #1F2937;
        }

        /* Specialty Text */
        .specialty-text {
          font-size: 13px;
          font-weight: 400;
          line-height: 19px;
          margin: 0;
          color: #6B7280;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }

        /* Bottom Row: Experience + Location */
        .bottom-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          line-height: 18px;
          color: #6B7280;
          min-width: 0;
        }

        .info-section {
          display: flex;
          align-items: center;
          gap: 3px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }

        .info-icon {
          flex-shrink: 0;
          stroke-width: 1.5;
        }

        .info-text {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }

        .divider {
          width: 1px;
          height: 14px;
          background-color: #D1D5DB;
          flex-shrink: 0;
        }

        /* Arrow Button */
        .arrow-button {
          flex-shrink: 0;
          width: 38px;
          height: 38px;
          min-width: 38px;
          border-radius: 50%;
          background-color: #F3F4F6;
          border: 1px solid #E5E7EB;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
          color: #374151;
          stroke-width: 2.5;
        }

        .card-link:hover .arrow-button {
          background-color: #FFFFFF;
          box-shadow: 0 2px 8px rgba(20, 65, 75, 0.12);
          transform: scale(1.05);
        }

        /* Staggered Animation */
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Mobile Responsive */
        @media (max-width: 640px) {
          .card-container {
            width: 100%;
            max-width: 100%;
          }

          .card-wrapper {
            padding: 12px;
          }

          .image-container {
            width: 64px;
            min-width: 64px;
            max-width: 64px;
            height: 64px;
          }

          .provider-image {
            width: 64px;
            height: 64px;
          }

          .image-fallback {
            width: 64px;
            height: 64px;
            font-size: 16px;
          }

          .arrow-button {
            width: 36px;
            height: 36px;
            min-width: 36px;
          }

          .arrow-button svg {
            width: 14px;
            height: 14px;
          }
        }
      `}</style>
    </article>
  );
}
