-- Align PostgreSQL CHECK constraint with com.assetflow.enums.AssetStatus
UPDATE assets SET status = 'EXPIRED' WHERE status = 'RETIRED';

ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_status_check;

ALTER TABLE assets ADD CONSTRAINT assets_status_check
    CHECK (status IN ('AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE', 'EXPIRED'));
