# VV Properties Database Backup & Disaster Recovery Runbook

This guide outlines the system configurations, automated schedules, and recovery pipelines to secure the platform database and media storage assets.

## 1. Automated Backups with Cloud Scheduler & Cloud Functions

Firestore backups are executed daily via a Cloud Scheduler cron job triggering an administrative Cloud Function that interfaces with the Google Cloud Storage bucket and the Firestore Admin API.

### Backup Execution Command
To manually trigger a Firestore database export to your backup storage bucket:
```bash
gcloud firestore export gs://[YOUR_BACKUP_BUCKET_NAME]/firestore-backups-scheduled
```

## 2. Full Restoration & Disaster Recovery Pipeline

In the event of data corruption, system failures, or deployment rolls, follow these recovery commands:

### Restore Complete Database Export
```bash
gcloud firestore import gs://[YOUR_BACKUP_BUCKET_NAME]/firestore-backups-scheduled/[EXPORT_TIMESTAMP]/
```

### Target Specific Collection Import (e.g. Properties Collection)
```bash
gcloud firestore import \
  --collection-ids=properties \
  gs://[YOUR_BACKUP_BUCKET_NAME]/firestore-backups-scheduled/[EXPORT_TIMESTAMP]/
