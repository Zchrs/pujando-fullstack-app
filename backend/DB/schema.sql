CREATE TABLE IF NOT EXISTS auctions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  payload LONGTEXT NOT NULL,
  numeric_price BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS auction_bid_reservations (
  id VARCHAR(36) PRIMARY KEY,
  auction_id INT NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  cost BIGINT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  highest_bid BIGINT,
  guest_details TEXT,
  status VARCHAR(24) NOT NULL,
  payment_reference VARCHAR(150),
  resolved_at DATETIME,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (auction_id, status)
);
CREATE TABLE IF NOT EXISTS auction_bid_slots (
  auction_id INT NOT NULL,
  slot_index BIGINT NOT NULL,
  reservation_id VARCHAR(36) NOT NULL,
  unit_cost BIGINT NOT NULL,
  PRIMARY KEY (auction_id, slot_index),
  INDEX (reservation_id)
);
CREATE TABLE IF NOT EXISTS payment_details (
  id TINYINT PRIMARY KEY,
  breb_key VARCHAR(150) NOT NULL,
  qr_data MEDIUMBLOB NOT NULL,
  qr_mime VARCHAR(40) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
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
CREATE TABLE IF NOT EXISTS auction_bids (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  auction_id INT NOT NULL,
  amount BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (auction_id)
);
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY, country VARCHAR(100), name VARCHAR(150),
  lastname VARCHAR(150), state VARCHAR(100), city VARCHAR(100), phone VARCHAR(40),
  email VARCHAR(254) UNIQUE, address VARCHAR(255), role VARCHAR(50),
  password VARCHAR(255), verificationToken VARCHAR(255), isVerified BOOLEAN DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS advisors (
  id VARCHAR(64) PRIMARY KEY, country VARCHAR(100), name VARCHAR(150),
  lastname VARCHAR(150), typeDoc VARCHAR(50), dnaId VARCHAR(64), expDate VARCHAR(50),
  state VARCHAR(100), city VARCHAR(100), address VARCHAR(255), phone VARCHAR(40),
  email VARCHAR(254) UNIQUE, password VARCHAR(255), verificationToken VARCHAR(255),
  isVerified BOOLEAN DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS admins (
  id VARCHAR(64) PRIMARY KEY, fullname VARCHAR(255), email VARCHAR(254) UNIQUE,
  pass VARCHAR(255), codeAccess VARCHAR(100)
);
CREATE TABLE IF NOT EXISTS registration_codes_admins (
  id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(100) UNIQUE,
  is_active BOOLEAN DEFAULT TRUE, created_by VARCHAR(64), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS properties (
  id VARCHAR(64) PRIMARY KEY, ref VARCHAR(100), name VARCHAR(255), city VARCHAR(100),
  price DECIMAL(16,2), area VARCHAR(50), district VARCHAR(100), category VARCHAR(100),
  furnished VARCHAR(50), admon VARCHAR(50), description TEXT, bedRoom VARCHAR(50),
  bathRoom VARCHAR(50), diningRoom VARCHAR(50), closets VARCHAR(50), kitchen VARCHAR(50),
  floor VARCHAR(50), parking VARCHAR(50), stratum VARCHAR(50), clothing VARCHAR(50),
  action VARCHAR(50), qr_code LONGTEXT, admin_id VARCHAR(64), user_id VARCHAR(64),
  manager_id VARCHAR(64), image TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pending_properties LIKE properties;
CREATE TABLE IF NOT EXISTS properties_img (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, property_id VARCHAR(64), img_url TEXT
);
CREATE TABLE IF NOT EXISTS recent_properties (
  property_id VARCHAR(64) PRIMARY KEY, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sell_properties (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, property_id VARCHAR(64), admin_id VARCHAR(64),
  user_id VARCHAR(64), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rent_properties LIKE sell_properties;
CREATE TABLE IF NOT EXISTS sold_properties (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, property_id VARCHAR(64), name VARCHAR(255),
  price DECIMAL(16,2), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rented_properties LIKE sold_properties;
CREATE TABLE IF NOT EXISTS manager_guests (
  id VARCHAR(64) PRIMARY KEY, name VARCHAR(150), doc_id VARCHAR(64), email VARCHAR(254),
  phone VARCHAR(40), property_id VARCHAR(64), user_id VARCHAR(64)
);
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(64) PRIMARY KEY, name VARCHAR(255), price DECIMAL(16,2), quantity INT,
  description TEXT, image TEXT, category VARCHAR(100)
);
CREATE TABLE IF NOT EXISTS products_img (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, product_id VARCHAR(64), img_url TEXT
);
CREATE TABLE IF NOT EXISTS wish_list (
  id VARCHAR(64) DEFAULT (UUID()) PRIMARY KEY, user_id VARCHAR(64), product_id VARCHAR(64),
  price DECIMAL(16,2), quantity INT, UNIQUE (user_id, product_id)
);
CREATE TABLE IF NOT EXISTS user_cart LIKE wish_list;
CREATE TABLE IF NOT EXISTS cart LIKE wish_list;
CREATE TABLE IF NOT EXISTS ratings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, product_id VARCHAR(64), user_id VARCHAR(64),
  rating DECIMAL(4,2), UNIQUE (product_id, user_id)
);
CREATE TABLE IF NOT EXISTS likes (
  id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64), property_id VARCHAR(64), `like` BOOLEAN
);
CREATE TABLE IF NOT EXISTS issues (
  id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64), fullname VARCHAR(255), email VARCHAR(254),
  title VARCHAR(255), description TEXT, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pending_issues LIKE issues;
CREATE TABLE IF NOT EXISTS issues_img (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, property_id VARCHAR(64), img_url TEXT
);
CREATE TABLE IF NOT EXISTS pqrs_data (
  id VARCHAR(64) PRIMARY KEY, fullname VARCHAR(255), dnaId VARCHAR(64), phone VARCHAR(40),
  email VARCHAR(254), address VARCHAR(255), title VARCHAR(255), description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pqrs_img (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, pqrs_id VARCHAR(64), img_url TEXT
);
CREATE TABLE IF NOT EXISTS newsletter (id VARCHAR(64) PRIMARY KEY, email VARCHAR(254) UNIQUE);
CREATE TABLE IF NOT EXISTS invitations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(100), createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS recovery_codes (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(254), code VARCHAR(100),
  used BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS purchased_ (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, property_id VARCHAR(64), name VARCHAR(255),
  price DECIMAL(16,2), quantity INT
);
;
CREATE TABLE IF NOT EXISTS testimonials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  auction_id INT NULL,
  display_name VARCHAR(150) NOT NULL,
  use_alias BOOLEAN DEFAULT FALSE,
  city VARCHAR(100),
  product_title VARCHAR(255) NOT NULL,
  bids_bought INT NOT NULL DEFAULT 0,
  quote TEXT NOT NULL,
  product_image TEXT NOT NULL,
  avatar_image TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  INDEX (created_at)
);
