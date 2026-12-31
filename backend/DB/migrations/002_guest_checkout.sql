-- Run once on existing databases outside the managed development environment.
ALTER TABLE auction_bid_reservations ADD COLUMN guest_details TEXT;
