// ===== js/main.js =====
let currentUser = null;
const apiBase = (window.location.pathname.includes('/pages/') ? '../api/' : './api/');

// --- Utilities ---
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showLoader() {
    const loader = document.getElementById('loader');
    if (loader) loader.style.display = 'flex';
}

function hideLoader() {
    console.log('Hiding loader...');
    const loader = document.getElementById('loader');
    if (loader) {
        loader.style.display = 'none';
    } else {
        console.warn('Loader element not found');
    }
}

// --- API Mock (بدون backend) ---
async function apiFetch(endpoint, method = 'GET', body = null) {
    console.log('API Call:', endpoint, method, body);
    
    // Mock data للمعرض
    if (endpoint.includes('tayo_store/products.php')) {
        return {
            success: true,
            data: [
                {
                    id: 1,
                    name: 'كتاب المزامير',
                    description: 'كتاب المزامير اليومية',
                    price: 50,
                    cash_price: 100,
                    stock: 15,
                    category: 'كتب',
                    image_url: null
                },
                {
                    id: 2,
                    name: 'ميدالية فضية',
                    description: 'ميدالية عليها صليب',
                    price: 30,
                    cash_price: 60,
                    stock: 8,
                    category: 'هدايا',
                    image_url: null
                },
                {
                    id: 3,
                    name: 'قاموس قبطي',
                    description: 'قاموس كلمات قبطية',
                    price: 75,
                    cash_price: 150,
                    stock: 3,
                    category: 'كتب',
                    image_url: null
                }
            ]
        };
    }
    
    if (endpoint.includes('deacon/profile.php')) {
        return {
            success: true,
            data: {
                name: 'بيتر ممدوح',
                tayo_points: 120
            }
        };
    }
    
    if (endpoint.includes('tayo_store/my_orders.php')) {
        return {
            success: true,
            data: [
                {
                    id: 101,
                    product_name: 'كتاب المزامير',
                    product_price: 50,
                    status: 'pending',
                    order_date: '2026-03-01',
                    payment_method: 'points',
                    points_used: 50,
                    cash_paid: null
                },
                {
                    id: 102,
                    product_name: 'ميدالية فضية',
                    product_price: 30,
                    status: 'approved',
                    order_date: '2026-02-25',
                    payment_method: 'mixed',
                    points_used: 20,
                    cash_paid: 20
                }
            ]
        };
    }
    
    if (endpoint.includes('deacon/dashboard.php')) {
        return {
            success: true,
            data: {
                stage_name: 'مرحلة تالتة و رابعة ابتدائي',
                stage_color: '#10B981',
                attendance: { percentage: 85 },
                tayo: { total_points: 120, rank: 3 },
                announcements: [
                    { title: 'اجتماع الخدام', content: 'اجتماع يوم الجمعة الساعة 6' }
                ]
            }
        };
    }
    
    return { success: true, data: [] };
}

// --- Auth (من غير backend) ---
async function checkAuth() {
    console.log('Checking auth...');
    
    const isLogin = window.location.pathname.includes('login.html');
    const isProtected = window.location.pathname.includes('/pages/') && !isLogin && !window.location.pathname.includes('index.html');

    try {
        // محاكاة مستخدم وهمي
        currentUser = {
            id: 1,
            name: 'بيتر ممدوح',
            username: 'peter',
            role: 'deacon', // غيرها لـ 'admin', 'servant', 'parent'
            role_display: 'شماس',
            stages: [{ id: 3, stage_name: 'مرحلة تالتة ورابعة ابتدائي' }],
            tayo_points: 120
        };

        console.log('Current user:', currentUser);

        // لو في صفحة محمية
        if (isProtected) {
            console.log('Protected page detected');
            
            // التحقق من صلاحية الوصول للصفحة
            if (!checkPageAccess(window.location.pathname)) {
                hideLoader();
                return;
            }
            
            // تحديث واجهة المستخدم
            updateUIShell();
            
            // تهيئة الصفحة
            await initPage();
        }
        
        // إخفاءloader في كل الأحوال
        hideLoader();
        
    } catch (error) {
        console.error('Error in checkAuth:', error);
        hideLoader();
    }
}

// دالة التحقق من صلاحية الوصول لكل صفحة
function checkPageAccess(path) {
    if (!currentUser) return false;
    
    const role = currentUser.role;
    
    // الصفحات المسموحة لكل دور
    const accessRules = {
        'admin': {
            allowed: ['dashboard.html', 'admin.html', 'admin_store.html', 'tayo.html', 'materials.html', 'exam.html', 'attendance.html', 'tayo_store.html', 'my_orders.html'],
            default: 'admin.html'
        },
        'servant': {
            allowed: ['dashboard.html', 'tayo.html', 'materials.html', 'exam.html', 'attendance.html'],
            default: 'dashboard.html'
        },
        'deacon': {
            allowed: ['dashboard.html', 'tayo.html', 'materials.html', 'exam.html', 'attendance.html', 'tayo_store.html', 'my_orders.html'],
            default: 'dashboard.html'
        },
        'parent': {
            allowed: ['parent.html'],
            default: 'parent.html'
        }
    };

    // استخراج اسم الصفحة من المسار
    const pageName = path.split('/').pop();
    
    console.log(`Checking access for ${role} to ${pageName}`);
    
    // لو الصفحة مسموحة للدور ده
    if (accessRules[role]?.allowed.includes(pageName)) {
        return true;
    }
    
    // لو مش مسموح، حول للصفحة الافتراضية بتاعته
    console.log(`Access denied for ${role} to ${pageName}. Redirecting to ${accessRules[role]?.default}`);
    if (accessRules[role]?.default) {
        window.location.href = accessRules[role].default;
    } else {
        window.location.href = 'login.html';
    }
    return false;
}

function redirectBasedOnRole(role) {
    const paths = {
        'admin': 'admin.html',
        'servant': 'dashboard.html',
        'deacon': 'dashboard.html',
        'parent': 'parent.html'
    };
    window.location.href = paths[role] || 'dashboard.html';
}

async function doLogin(username, password) {
    showLoader();
    // محاكاة تسجيل دخول ناجح
    setTimeout(() => {
        showToast('تم تسجيل الدخول بنجاح', 'success');
        setTimeout(() => redirectBasedOnRole(currentUser.role), 1000);
    }, 1000);
}

async function doLogout() {
    window.location.href = '../index.html';
}

// --- UI Updates ---
function updateUIShell() {
    console.log('Updating UI shell');
    
    if (!currentUser) return;
    
    // تحديث أسماء المستخدمين
    document.querySelectorAll('.user-name').forEach(e => {
        if (e) e.textContent = currentUser.name;
    });
    
    document.querySelectorAll('.user-role').forEach(e => {
        if (e) e.textContent = currentUser.role_display;
    });
    
    document.querySelectorAll('.user-avatar, .user-avatar-dom').forEach(e => {
        if (e) e.textContent = currentUser.name.charAt(0);
    });

    // Sidebar logic - إخفاء العناصر حسب الدور
    document.querySelectorAll('.nav-item').forEach(item => {
        try {
            const roles = item.dataset.roles ? item.dataset.roles.split(',') : [];
            if (roles.length > 0 && !roles.includes(currentUser.role)) {
                item.style.display = 'none';
            } else {
                item.style.display = 'block';
            }
        } catch (e) {
            console.warn('Error processing nav item:', e);
        }
    });

    // زر تسجيل الخروج
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => { 
            e.preventDefault(); 
            doLogout(); 
        });
    }
}

// --- Page Initializers ---
async function initPage() {
    const path = window.location.pathname;
    console.log('Initializing page:', path, 'for role:', currentUser?.role);
    
    try {
        if (path.includes('dashboard.html')) await initDashboard();
        else if (path.includes('admin.html')) await initAdmin();
        else if (path.includes('tayo.html')) await initTayo();
        else if (path.includes('exam.html')) await initExam();
        else if (path.includes('materials.html')) await initMaterials();
        else if (path.includes('attendance.html')) await initAttendance();
        else if (path.includes('parent.html')) await initParent();
        else if (path.includes('tayo_store.html')) await initTayoStore();
        else if (path.includes('my_orders.html')) await initMyOrders();
        else if (path.includes('admin_store.html')) await initAdminStore();
    } catch (error) {
        console.error('Error in initPage:', error);
    }
}

// === Dashboard ===
async function initDashboard() {
    console.log('Initializing dashboard for role:', currentUser.role);
    
    const container = document.getElementById('dashboardContent');
    if (!container) {
        console.error('dashboardContent element not found');
        return;
    }
    
    if (currentUser.role === 'deacon') {
        const data = await apiFetch('deacon/dashboard.php');
        if (!data) return;
        const d = data.data;

        container.innerHTML = `
            <div class="greeting-card">
                <h2>أهلاً يا ${currentUser.name} ✝</h2>
                <span class="badge" style="background:${d.stage_color};font-size:1.2rem;padding:0.5rem 1rem">
                    ${d.stage_name}
                </span>
            </div>

            <div class="stats-grid">
                <div class="stat-item">
                    <div class="stat-icon">📈</div>
                    <div class="stat-info"><h3>نسبة الحضور</h3><div class="stat-value">${d.attendance.percentage}%</div></div>
                </div>
                <div class="stat-item">
                    <div class="stat-icon tayo-crown">👑</div>
                    <div class="stat-info"><h3>نقاط الطايو</h3><div class="stat-value">${d.tayo.total_points}</div></div>
                </div>
                <div class="stat-item">
                    <div class="stat-icon">🏅</div>
                    <div class="stat-info"><h3>الترتيب بالمرحلة</h3><div class="stat-value">#${d.tayo.rank}</div></div>
                </div>
            </div>
        `;
    }
}

// === Tayo Store ===
async function initTayoStore() {
    console.log('Initializing Tayo Store');
    
    // التأكد أن الشماس فقط هو اللي يقدر يشتري
    if (currentUser.role !== 'deacon' && currentUser.role !== 'admin') {
        window.location.href = 'dashboard.html';
        return;
    }
    
    const container = document.getElementById('productsGrid');
    if (!container) {
        console.error('productsGrid element not found');
        return;
    }
    
    const res = await apiFetch('tayo_store/products.php');
    if (!res?.data) return;

    const userRes = await apiFetch('deacon/profile.php');
    const userPoints = userRes?.data?.tayo_points || 0;

    const balanceEl = document.getElementById('pointsBalance');
    if (balanceEl) {
        balanceEl.innerHTML = `<span>${userPoints}</span> نقطة متاحة`;
    }

    container.innerHTML = res.data.map(product => `
        <div class="product-card">
            ${product.stock <= 5 ? `<div class="product-badge">🔥 آخر ${product.stock} قطع</div>` : ''}
            <div class="product-image">
                ${product.image_url ? `<img src="${product.image_url}" style="width:100%; height:100%; object-fit:cover;">` : '🎁'}
            </div>
            <div class="product-details">
                <h3 class="product-title">${product.name}</h3>
                <p class="product-desc">${product.description || 'لا يوجد وصف'}</p>
                
                <div class="product-price">
                    <div class="price-points">
                        ${product.price} <small>نقطة</small>
                    </div>
                    ${product.cash_price ? `
                        <div class="price-cash">
                            أو ${product.cash_price} جنيه
                        </div>
                    ` : ''}
                </div>

                <div class="product-stock ${product.stock <= 3 ? 'low-stock' : ''}">
                    المخزون: ${product.stock} قطعة
                </div>

                <button class="btn-buy" 
                        onclick="alert('وهمي - تم الطلب')"
                        ${product.stock === 0 ? 'disabled' : ''}>
                    ${product.stock === 0 ? 'نفذ من المخزون' : '🛒 اشتر الآن'}
                </button>
            </div>
        </div>
    `).join('');
}

// === My Orders ===
async function initMyOrders() {
    console.log('Initializing My Orders');
    
    // التأكد أن الشماس فقط هو اللي يقدر يشوف طلباته
    if (currentUser.role !== 'deacon' && currentUser.role !== 'admin') {
        window.location.href = 'dashboard.html';
        return;
    }
    
    const container = document.getElementById('ordersContainer');
    if (!container) {
        console.error('ordersContainer element not found');
        return;
    }
    
    const res = await apiFetch('tayo_store/my_orders.php');
    if (!res?.data) return;

    const orders = res.data;

    if (orders.length === 0) {
        container.innerHTML = `
            <div class="empty-orders">
                <div class="empty-icon">📦</div>
                <h3 style="margin-bottom:1rem">لا توجد طلبات حتى الآن</h3>
                <p class="text-muted" style="margin-bottom:2rem">تصفح المتجر واختر منتجاتك المفضلة</p>
                <a href="tayo_store.html" class="btn btn-primary">تسوق الآن</a>
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-status ${order.status}">
                ${order.status === 'pending' ? 'قيد المراجعة' : 
                  order.status === 'approved' ? 'تم الموافقة' :
                  order.status === 'rejected' ? 'مرفوض' : 'تم التسليم'}
            </div>
            
            <div class="order-header">
                <span class="order-id">#${order.id}</span>
                <span class="order-date">${new Date(order.order_date).toLocaleDateString('ar-EG')}</span>
            </div>

            <div class="order-product">
                <div class="product-image">
                    ${order.product_image || '🎁'}
                </div>
                <div class="product-info">
                    <div class="product-name">${order.product_name}</div>
                    <div class="product-price">${order.product_price} نقطة</div>
                </div>
            </div>

            <div class="order-payment">
                <div class="payment-row">
                    <span>طريقة الدفع:</span>
                    <span>
                        ${order.payment_method === 'points' ? '👑 نقاط الطايو' : 
                          order.payment_method === 'cash' ? '💵 كاش' : '🔄 مختلط'}
                    </span>
                </div>
                ${order.points_used ? `
                    <div class="payment-row">
                        <span>النقاط المستخدمة:</span>
                        <span style="color:var(--secondary-color); font-weight:700">${order.points_used}</span>
                    </div>
                ` : ''}
                ${order.cash_paid ? `
                    <div class="payment-row">
                        <span>المبلغ النقدي:</span>
                        <span style="color:var(--success-color); font-weight:700">${order.cash_paid} جنيه</span>
                    </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Bootstrap
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded');
    
    // Add loader html to body if not exists
    if (!document.getElementById('loader')) {
        const l = document.createElement('div');
        l.id = 'loader'; 
        l.innerHTML = `<div class="spinner"></div><p style="color:var(--text-muted);font-weight:bold;margin-top:1rem">جاري التحميل...</p>`;
        document.body.appendChild(l);
        console.log('Loader added to DOM');
    }

    // Landing Page Interactions
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('navMenu');
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            hamburger.classList.toggle('active');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                hamburger.classList.remove('active');
            });
        });
    }

    // Dark Mode Toggle
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        darkModeToggle.innerHTML = savedTheme === 'dark' ? '☀️' : '🌙';

        darkModeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            darkModeToggle.innerHTML = newTheme === 'dark' ? '☀️' : '🌙';
        });
    }

    // Sticky Header
    const header = document.querySelector('.header');
    if (header) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    // Auth route check
    const path = window.location.pathname;
    console.log('Current path:', path);
    
    if (path.includes('login.html')) {
        console.log('Login page detected');
        hideLoader();
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                doLogin(
                    document.getElementById('username')?.value || 'test',
                    document.getElementById('password')?.value || 'test'
                );
            });
        }
    } else if (path.includes('register.html')) {
        console.log('Register page detected');
        hideLoader();
    } else if (path.includes('/pages/') && !path.includes('index.html')) {
        console.log('Protected page detected');
        checkAuth();
    } else {
        console.log('Public page detected');
        hideLoader();
    }
});

// دالات وهمية للصفحات التانية (عشان منع error)
async function initAdmin() { console.log('Admin page - mock'); }
async function initTayo() { console.log('Tayo page - mock'); }
async function initExam() { console.log('Exam page - mock'); }
async function initMaterials() { console.log('Materials page - mock'); }
async function initAttendance() { console.log('Attendance page - mock'); }
async function initParent() { console.log('Parent page - mock'); }
async function initAdminStore() { console.log('Admin Store page - mock'); } 