CREATE UNIQUE INDEX IF NOT EXISTS uq_one_open_maintenance_per_asset
    ON maintenance_requests (asset_id)
    WHERE status IN ('OPEN', 'IN_PROGRESS');
