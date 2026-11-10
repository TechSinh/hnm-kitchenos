import puppeteer from 'puppeteer';

// ⚠️ DANH SÁCH TẤT CẢ CÁC MENU CẦN TEST
const ROUTES = [
    '/',                        // Dashboard
    '/pos-mart',                // POS Siêu thị
    '/pos-canteen',             // POS Căng tin T2
    '/pos-beverage-t2',         // Quầy nước T2
    '/pos-canteen-t4',          // POS Căng tin T4
    '/canteen-shift',           // Ca căng tin
    '/meal-distribution',       // Cấp phát suất ăn
    '/products',                // Hàng hóa siêu thị
    '/menu-manager',            // Quản lý thực đơn
    '/dishes',                  // Món ăn & Công thức
    '/yield-rate',              // Định mức hao hụt
    '/b1-routing',              // Điều hành bếp B1
    '/patients',                // Bệnh nhân
    '/clinical-meals',          // Suất ăn bệnh lý
    '/food-preparation',        // Nhật ký sơ chế
    '/waste',                   // Hao hụt
    '/import',                  // Nhập kho
    '/inventory',               // Tổng quan kho
    '/export',                  // Xuất kho
    '/stocktake',               // Kiểm kê
    '/expiry',                  // Cảnh báo hết hạn
    '/suppliers',               // Nhà cung cấp
    '/po',                      // Đơn mua hàng
    '/contracts',               // Hợp đồng
    '/finance',                 // Báo cáo tài chính
    '/debt',                    // Công nợ
    '/staff',                   // Nhân sự
    '/recruitment',             // Tuyển dụng
    '/attendance',              // Chấm công
    '/payroll',                 // Bảng lương
    '/qa-inspection',           // Kiểm tra & Kỷ luật
    '/qa-three-step',           // Kiểm thực 3 bước
    '/qa-incidents',            // Sự cố ATTP
    '/qa-survey',               // Khảo sát hài lòng
    '/documents',               // Tài liệu
    '/correspondences',         // Công văn
    '/settings'                 // Cài đặt
];

async function runTest() {
    console.log('🤖 Đang khởi động Trình duyệt tự động...');
    
    // Mở trình duyệt (headless: false để bạn nhìn thấy nó tự động click)
    const browser = await puppeteer.launch({ headless: false, defaultViewport: { width: 1440, height: 900 } });
    const page = await browser.newPage();

    let errorCount = 0;
    let currentRoute = '';

    // Lắng nghe lỗi từ Console của trình duyệt
    page.on('console', msg => {
        if (msg.type() === 'error') {
            console.log(`\n❌ [LỖI TẠI ${currentRoute}]: ${msg.text()}`);
            errorCount++;
        }
    });

    // Lắng nghe lỗi do React crash (màn hình trắng)
    page.on('pageerror', error => {
        console.log(`\n💥 [CRASH TẠI ${currentRoute}]: ${error.message}`);
        errorCount++;
    });

    // Mở trang web
    console.log('👉 Vui lòng đăng nhập tài khoản Admin trên trình duyệt vừa mở.');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    
    // Đợi 20 giây để bạn tự đăng nhập
    console.log('⏳ Đang đợi 20 giây để bạn đăng nhập...');
    await new Promise(r => setTimeout(r, 20000));

    // Bắt đầu duyệt qua từng Menu
    console.log('\n🚀 BẮT ĐẦU QUÉT TỰ ĐỘNG CÁC MENU...\n');
    for (const route of ROUTES) {
        currentRoute = route;
        console.log(`Đang test: ${route}...`);
        try {
            await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle2', timeout: 10000 });
            // Đợi 2 giây để các API fetch dữ liệu xong
            await new Promise(r => setTimeout(r, 2000)); 
        } catch (e) {
            console.log(`⚠️ Không thể tải trang ${route}: ${e.message}`);
        }
    }

    console.log(`\n🎉 ĐÃ QUÉT XONG! Tổng cộng có ${errorCount} lỗi phát sinh.`);
    if (errorCount > 0) {
        console.log('👉 Hãy nhìn lên trên (hoặc kéo lên) để xem chi tiết các lỗi tại từng trang.');
    } else {
        console.log('✅ TUYỆT VỜI! Không phát hiện lỗi Console nào.');
    }

    // Giữ trình duyệt mở để bạn xem
    await new Promise(r => setTimeout(r, 10000));
    await browser.close();
}

runTest();