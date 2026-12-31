-- Run once on existing databases when not using the managed development database.
ALTER TABLE auction_bid_reservations ADD COLUMN quantity INT NOT NULL DEFAULT 1;
