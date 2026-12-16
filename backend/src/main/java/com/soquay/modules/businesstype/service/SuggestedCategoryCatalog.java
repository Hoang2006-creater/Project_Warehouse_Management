package com.soquay.modules.businesstype.service;

import com.soquay.modules.businesstype.dto.response.SuggestedCategoryResponse;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Provides curated suggested category templates per business type code.
 * These are purely suggestions; owners freely select, customize, add, or skip them.
 */
@Component
public class SuggestedCategoryCatalog {

    private static final Map<String, List<SuggestedCategoryResponse>> CATALOG = Map.ofEntries(
            Map.entry("COFFEE", List.of(
                    new SuggestedCategoryResponse("Cà phê", "Cà phê truyền thống, phin và espresso", 1),
                    new SuggestedCategoryResponse("Trà", "Trà trái cây, trà nóng và trà ủ lạnh", 2),
                    new SuggestedCategoryResponse("Nước ép", "Nước ép trái cây tươi nguyên chất", 3),
                    new SuggestedCategoryResponse("Sinh tố", "Sinh tố trái cây theo mùa", 4),
                    new SuggestedCategoryResponse("Đá xay", "Đồ uống đá xay và kem tươi", 5),
                    new SuggestedCategoryResponse("Bánh ngọt", "Bánh ăn kèm đồ uống tại quầy", 6),
                    new SuggestedCategoryResponse("Topping", "Thạch, trân châu, kem cheese thêm", 7)
            )),
            Map.entry("FOOD", List.of(
                    new SuggestedCategoryResponse("Món chính", "Cơm, bún, phở, mì và suất ăn chính", 1),
                    new SuggestedCategoryResponse("Món ăn kèm", "Rau, trứng, chả, món gọi thêm", 2),
                    new SuggestedCategoryResponse("Khai vị & Ăn vặt", "Nem rán, khoai chiên, gỏi cuốn", 3),
                    new SuggestedCategoryResponse("Đồ uống", "Trà đá, nước ngọt, nước suối", 4),
                    new SuggestedCategoryResponse("Tráng miệng", "Chè, trái cây, sữa chua", 5)
            )),
            Map.entry("GIO_CHA", List.of(
                    new SuggestedCategoryResponse("Giò lụa", "Giò lụa truyền thống bán theo kg/cây", 1),
                    new SuggestedCategoryResponse("Giò bò", "Giò bò đặc sản", 2),
                    new SuggestedCategoryResponse("Giò tai", "Giò xào, giò tai giòn", 3),
                    new SuggestedCategoryResponse("Chả quế", "Chả quế nướng thơm", 4),
                    new SuggestedCategoryResponse("Chả cốm", "Chả cốm Hà Nội", 5),
                    new SuggestedCategoryResponse("Nem chua", "Nem chua, nem thính ăn liền", 6),
                    new SuggestedCategoryResponse("Thực phẩm khác", "Bánh chưng, ruốc, chả mực và món kèm", 7)
            )),
            Map.entry("GROCERY", List.of(
                    new SuggestedCategoryResponse("Đồ uống", "Nước ngọt, nước suối, bia và nước tăng lực", 1),
                    new SuggestedCategoryResponse("Bánh kẹo", "Snack, bánh quy, kẹo các loại", 2),
                    new SuggestedCategoryResponse("Mì ăn liền", "Mì gói, miến, phở, cháo ăn liền", 3),
                    new SuggestedCategoryResponse("Gia vị", "Nước mắm, dầu ăn, hạt nêm, đường muối", 4),
                    new SuggestedCategoryResponse("Đồ gia dụng", "Giấy ăn, nước rửa chén, bột giặt", 5),
                    new SuggestedCategoryResponse("Sữa", "Sữa tươi, sữa đặc, sữa chua", 6),
                    new SuggestedCategoryResponse("Thực phẩm khô", "Gạo, đậu, đồ hộp, đồ khô", 7)
            )),
            Map.entry("BAKERY", List.of(
                    new SuggestedCategoryResponse("Bánh mì", "Bánh mì lạt, bánh mì nhân mặn/ngọt", 1),
                    new SuggestedCategoryResponse("Bánh ngọt", "Croissant, bông lan, su kem, tart", 2),
                    new SuggestedCategoryResponse("Bánh kem", "Bánh sinh nhật, bánh mousse cắt lát", 3),
                    new SuggestedCategoryResponse("Bánh quy & Khô", "Bánh quy bơ, biscotti, đóng hộp", 4),
                    new SuggestedCategoryResponse("Đồ uống", "Cà phê, trà, sữa ăn kèm bánh", 5)
            )),
            Map.entry("MILK_TEA", List.of(
                    new SuggestedCategoryResponse("Trà sữa", "Trà sữa truyền thống và vị đặc trưng", 1),
                    new SuggestedCategoryResponse("Trà trái cây", "Trà đào, trà vải, trà chanh tươi", 2),
                    new SuggestedCategoryResponse("Sữa tươi trân châu", "Sữa tươi đường đen, matcha latte", 3),
                    new SuggestedCategoryResponse("Đá xay", "Matcha, socola và trái cây đá xay", 4),
                    new SuggestedCategoryResponse("Topping", "Trân châu, pudding, thạch, kem cheese", 5),
                    new SuggestedCategoryResponse("Đồ ăn vặt", "Bánh tráng, khô gà, hướng dương", 6)
            )),
            Map.entry("FRESH_FOOD", List.of(
                    new SuggestedCategoryResponse("Thịt tươi", "Thịt heo, thịt bò, gia cầm tươi", 1),
                    new SuggestedCategoryResponse("Hải sản", "Cá, tôm, mực và hải sản tươi", 2),
                    new SuggestedCategoryResponse("Rau củ quả", "Rau xanh, củ quả tươi mỗi ngày", 3),
                    new SuggestedCategoryResponse("Trái cây", "Trái cây nội địa và nhập khẩu", 4),
                    new SuggestedCategoryResponse("Trứng & Đậu phụ", "Trứng gà, trứng vịt, đậu hũ tươi", 5)
            )),
            Map.entry("FASHION", List.of(
                    new SuggestedCategoryResponse("Áo", "Áo thun, áo sơ mi, áo khoác", 1),
                    new SuggestedCategoryResponse("Quần", "Quần jeans, quần tây, quần short", 2),
                    new SuggestedCategoryResponse("Váy & Đầm", "Đầm công sở, váy dạo phố", 3),
                    new SuggestedCategoryResponse("Giày dép", "Giày thể thao, dép, sandal", 4),
                    new SuggestedCategoryResponse("Phụ kiện", "Túi xách, mũ nón, thắt lưng", 5)
            )),
            Map.entry("COSMETICS", List.of(
                    new SuggestedCategoryResponse("Chăm sóc da", "Sữa rửa mặt, toner, serum, kem dưỡng", 1),
                    new SuggestedCategoryResponse("Trang điểm", "Son môi, phấn phủ, kem nền", 2),
                    new SuggestedCategoryResponse("Chăm sóc cơ thể", "Sữa tắm, dưỡng thể, chống nắng", 3),
                    new SuggestedCategoryResponse("Chăm sóc tóc", "Dầu gội, dầu xả, dưỡng tóc", 4),
                    new SuggestedCategoryResponse("Nước hoa", "Nước hoa chiết và nguyên chai", 5)
            )),
            Map.entry("RETAIL", List.of(
                    new SuggestedCategoryResponse("Hàng bán chạy", "Nhóm sản phẩm chủ lực tại quầy", 1),
                    new SuggestedCategoryResponse("Phụ kiện", "Phụ kiện bán kèm", 2),
                    new SuggestedCategoryResponse("Văn phòng phẩm", "Sổ bút, dụng cụ học tập & văn phòng", 3),
                    new SuggestedCategoryResponse("Đồ gia dụng", "Vật dụng tiện ích hằng ngày", 4),
                    new SuggestedCategoryResponse("Khác", "Sản phẩm tổng hợp khác", 5)
            )),
            Map.entry("OTHER", List.of(
                    new SuggestedCategoryResponse("Sản phẩm chính", "Nhóm sản phẩm kinh doanh chủ lực", 1),
                    new SuggestedCategoryResponse("Sản phẩm bán kèm", "Phụ kiện hoặc sản phẩm mua thêm", 2),
                    new SuggestedCategoryResponse("Khác", "Danh mục sản phẩm khác", 3)
            ))
    );

    public List<SuggestedCategoryResponse> getSuggestionsForCode(String code) {
        if (code == null) {
            return CATALOG.get("OTHER");
        }
        return CATALOG.getOrDefault(code.toUpperCase(), CATALOG.get("OTHER"));
    }
}
