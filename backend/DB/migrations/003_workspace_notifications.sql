CREATE TABLE IF NOT EXISTS workspace_notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  audience VARCHAR(16) NOT NULL,
  recipient_id VARCHAR(64),
  kind VARCHAR(40) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (audience, recipient_id, id)
);
CREATE TABLE IF NOT EXISTS workspace_notification_reads (
  notification_id BIGINT NOT NULL,
  reader_key VARCHAR(80) NOT NULL,
  PRIMARY KEY (notification_id, reader_key)
);
