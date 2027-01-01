# Lesson media

The [lesson screen](app/lessons/%5Bid%5D/video.tsx) uses Expo Video with playback speed controls and the subtitle tracks exposed by the player. A private lesson path identifies a Storage object. Access depends on course membership and temporary signed URLs. Never store a signed link in a public course description.

The lesson bucket allows files up to 50 MB. Compress material before upload, keep the source outside the app and test on a constrained connection. A 40 MB asset played 100 times transfers about 4 GB without caching. This implementation has no managed transcoder, adaptive streaming pipeline or automatic captioning.

[Offline downloads](components/platform/Offline.tsx) are native and expire after 24 hours. Account changes trigger cleanup. The [note queue](components/platform/LocalNotes.tsx) keeps pending work per owner and lesson, retries on return online, and uses client IDs to avoid duplicate inserts. Device storage is not a durable backup.

Verify enrollment, playback, seeking, captions, backgrounding, failed transfers, expiry, reconnect, revoked access and account switches on Android and iOS before distributing protected media. The local SQL tests check path ownership and access, not how a decoder handles a specific file.
