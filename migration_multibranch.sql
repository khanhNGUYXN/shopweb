-- Migration script for Multi-branch and Smart Routing
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS `branches` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL,
    `phone_number` VARCHAR(20),
    `address` VARCHAR(255) NOT NULL,
    `latitude` DOUBLE NOT NULL,
    `longitude` DOUBLE NOT NULL,
    `is_active` BOOLEAN DEFAULT TRUE,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `branches` (`id`, `name`, `phone_number`, `address`, `latitude`, `longitude`, `is_active`) VALUES
(1, 'Chi nhánh Hai Bà Trưng (Lê Thanh Nghị)', '024 3869 1234', '164 Lê Thanh Nghị, Phường Đồng Tâm, Quận Hai Bà Trưng, Hà Nội', 20.999518, 105.848037, 1),
(2, 'Chi nhánh Gia Lâm (KĐT Đặng Xá)', '024 3875 5678', 'Khu đô thị Đặng Xá, Xã Đặng Xá, Huyện Gia Lâm, Hà Nội', 21.016500, 105.945000, 1)
ON DUPLICATE KEY UPDATE 
    `name`=VALUES(`name`),
    `phone_number`=VALUES(`phone_number`),
    `address`=VALUES(`address`),
    `latitude`=VALUES(`latitude`),
    `longitude`=VALUES(`longitude`),
    `is_active`=VALUES(`is_active`);

CREATE TABLE IF NOT EXISTS `branch_inventories` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `branch_id` INT NOT NULL,
    `product_id` INT NOT NULL,
    `stock_quantity` INT NOT NULL DEFAULT 0,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_inventory_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_inventory_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
    UNIQUE KEY `unique_branch_product` (`branch_id`, `product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed inventory for existing products
INSERT INTO `branch_inventories` (`branch_id`, `product_id`, `stock_quantity`)
SELECT 1, p.id, GREATEST(COALESCE(p.stock_quantity, 50), 10)
FROM `products` p
ON DUPLICATE KEY UPDATE `stock_quantity` = VALUES(`stock_quantity`);

INSERT INTO `branch_inventories` (`branch_id`, `product_id`, `stock_quantity`)
SELECT 2, p.id, GREATEST(COALESCE(p.stock_quantity, 30), 5)
FROM `products` p
ON DUPLICATE KEY UPDATE `stock_quantity` = VALUES(`stock_quantity`);

-- Add branch_id to users if not exists
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'shop_app_demo' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'branch_id';

SET @stmt = IF(@col_exists = 0, 'ALTER TABLE `users` ADD COLUMN `branch_id` INT NULL, ADD CONSTRAINT `fk_user_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE SET NULL', 'SELECT 1');
PREPARE run_stmt FROM @stmt;
EXECUTE run_stmt;
DEALLOCATE PREPARE run_stmt;

-- Add branch_id, shipping_lat, shipping_lng, distance_km to orders if not exists
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'shop_app_demo' AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'branch_id';

SET @stmt = IF(@col_exists = 0, 'ALTER TABLE `orders` ADD COLUMN `branch_id` INT NULL, ADD COLUMN `shipping_lat` DOUBLE NULL, ADD COLUMN `shipping_lng` DOUBLE NULL, ADD COLUMN `distance_km` DOUBLE NULL, ADD CONSTRAINT `fk_order_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE SET NULL', 'SELECT 1');
PREPARE run_stmt FROM @stmt;
EXECUTE run_stmt;
DEALLOCATE PREPARE run_stmt;
