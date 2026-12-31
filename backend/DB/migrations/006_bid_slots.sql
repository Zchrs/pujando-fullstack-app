CREATE TABLE IF NOT EXISTS auction_bid_slots (
  auction_id INT NOT NULL,
  slot_index BIGINT NOT NULL,
  reservation_id VARCHAR(36) NOT NULL,
  unit_cost BIGINT NOT NULL,
  PRIMARY KEY (auction_id, slot_index),
  INDEX (reservation_id)
);
-- Después de crear la tabla, ejecutar node scripts/migrateBidSlots.js desde backend.
