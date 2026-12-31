ALTER TABLE auction_bid_reservations ADD COLUMN highest_bid BIGINT;
UPDATE auction_bid_reservations SET highest_bid = cost WHERE quantity = 1;
