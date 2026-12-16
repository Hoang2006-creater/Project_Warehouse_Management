-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V5: Seed Default Business Types (11) & Units (20)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

INSERT INTO business_types (code, name, description, icon, status, sort_order) VALUES
    ('COFFEE', 'Cà phê và đồ uống', 'Quán cà phê, đồ uống pha chế, đá xay và bánh ngọt nhẹ.', 'coffee', 'ACTIVE', 1),
    ('FOOD', 'Quán ăn', 'Quán cơm, bún phở, đồ ăn sáng, quán ăn gia đình và nhà hàng nhỏ.', 'utensils', 'ACTIVE', 2),
    ('GIO_CHA', 'Giò chả và thực phẩm chế biến', 'Cửa hàng giò lụa, chả quế, chả cốm, nem chua và thực phẩm chế biến sẵn.', 'beef', 'ACTIVE', 3),
    ('GROCERY', 'Cửa hàng tạp hóa', 'Bách hóa nhỏ, nước đóng chai, bánh kẹo, gia vị và nhu yếu phẩm hằng ngày.', 'shopping-basket', 'ACTIVE', 4),
    ('BAKERY', 'Tiệm bánh', 'Bánh mì, bánh ngọt, bánh kem, pastry và đồ uống đi kèm.', 'cake-slice', 'ACTIVE', 5),
    ('MILK_TEA', 'Trà sữa', 'Trà sữa, trà trái cây, trân châu và các loại topping pha chế.', 'cup-soda', 'ACTIVE', 6),
    ('FRESH_FOOD', 'Thực phẩm tươi sống', 'Thịt, cá, hải sản, rau củ quả và nông sản tươi bán theo cân/phần.', 'fish', 'ACTIVE', 7),
    ('FASHION', 'Thời trang', 'Quần áo, giày dép, túi xách và phụ kiện thời trang.', 'shirt', 'ACTIVE', 8),
    ('COSMETICS', 'Mỹ phẩm', 'Chăm sóc da, trang điểm, nước hoa và sản phẩm làm đẹp.', 'sparkles', 'ACTIVE', 9),
    ('RETAIL', 'Cửa hàng bán lẻ', 'Cửa hàng bán lẻ tổng hợp, văn phòng phẩm, gia dụng và phụ kiện.', 'store', 'ACTIVE', 10),
    ('OTHER', 'Loại hình khác', 'Mô hình hộ kinh doanh tự do, tùy chỉnh danh mục và sản phẩm linh hoạt.', 'layout-grid', 'ACTIVE', 11);

INSERT INTO units (code, name, symbol, unit_type, status) VALUES
    ('LY', 'Ly', 'ly', 'COUNT', 'ACTIVE'),
    ('COC', 'Cốc', 'cốc', 'COUNT', 'ACTIVE'),
    ('CAI', 'Cái', 'cái', 'COUNT', 'ACTIVE'),
    ('CHIEC', 'Chiếc', 'chiếc', 'COUNT', 'ACTIVE'),
    ('PHAN', 'Phần', 'phần', 'COUNT', 'ACTIVE'),
    ('SUAT', 'Suất', 'suất', 'COUNT', 'ACTIVE'),
    ('GOI', 'Gói', 'gói', 'COUNT', 'ACTIVE'),
    ('HOP', 'Hộp', 'hộp', 'COUNT', 'ACTIVE'),
    ('CHAI', 'Chai', 'chai', 'COUNT', 'ACTIVE'),
    ('LON', 'Lon', 'lon', 'COUNT', 'ACTIVE'),
    ('TUI', 'Túi', 'túi', 'COUNT', 'ACTIVE'),
    ('THUNG', 'Thùng', 'thùng', 'COUNT', 'ACTIVE'),
    ('GRAM', 'Gram', 'g', 'WEIGHT', 'ACTIVE'),
    ('KILOGRAM', 'Kilogram', 'kg', 'WEIGHT', 'ACTIVE'),
    ('LANG', 'Lạng', 'lạng', 'WEIGHT', 'ACTIVE'),
    ('MILILIT', 'Mililít', 'ml', 'VOLUME', 'ACTIVE'),
    ('LIT', 'Lít', 'l', 'VOLUME', 'ACTIVE'),
    ('MET', 'Mét', 'm', 'LENGTH', 'ACTIVE'),
    ('DOI', 'Đôi', 'đôi', 'COUNT', 'ACTIVE'),
    ('BO', 'Bộ', 'bộ', 'COUNT', 'ACTIVE');
