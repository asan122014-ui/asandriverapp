# Security rollout checklist

This branch keeps profile photos public as before, stores new KYC and trip
verification images as authenticated Cloudinary assets, and signs media links for
authorized API responses. This does not change existing public assets. Before
production rollout:

- Use a separate Cloudinary environment and fictional accounts for staging.
  Confirm the documented upload flows, reviewer access and photo expiration.
- Inventory existing KYC and trip verification media by delivery type. Migrate
  existing public assets to authenticated delivery, update only the matching
  database references, and invalidate the old CDN URLs after verifying access and
  retention. Do not run a bulk deletion or transformation without a backup and
  a reviewed migration plan.
- On fictional rides, confirm location is visible only to participating parents
  while the ride is active. Verify the app clears the marker after the ride.
- Release the backend and Parent app together once these checks pass. The Android
  GPS logging change needs a new Captain Android build; verify the installed
  release rather than relying only on source review.
