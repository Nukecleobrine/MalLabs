# Unlisted video uploader

- /videoplayer — password-protected upload action; no homepage or sitemap link.
- /watch/<id> — black video-only page that attempts audible autoplay, showing a Play with sound button if blocked.
- /video/<id> — redirect to the original video file on the public Blob CDN. The upload page also returns the direct CDN URL.

## Vercel setup
1. In the existing Vercel project, connect a **public** Vercel Blob store under Storage. It must provide BLOB_READ_WRITE_TOKEN (used by the client upload SDK).
2. Add a secret VIDEO_UPLOAD_PASSWORD (at least 24 characters, randomly generated) in the project's environment variables for Production. Never commit the password or Blob token.
3. Redeploy the production deployment after configuring environment variables.
4. Visit /videoplayer and test an MP4 (H.264 video / AAC audio). Open both generated URLs in a separate browser and confirm playback.
5. Set Vercel usage limits/alerts where available, and delete unwanted files in the Blob dashboard. Uploaded files are public to anyone with the URL, not private. A hidden URL is not access control.

Uploads are limited to 1 GiB (1024 MiB) and common video file extensions; no transcoding is performed. Browser and device codec support varies. Files are uploaded directly to Blob using scoped, expiring client tokens and automatic multipart transfers for files at least 100 MiB; storage and transfer quotas still apply. The password is checked server-side; use a strong random password and consider Vercel Firewall rate limiting for the upload endpoint.
