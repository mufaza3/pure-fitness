import { supabaseClient } from './Iib/supase.js';

// ─────────────────────────────────────────
//  UNIVERSAL PAGE TRANSITION SPLASH
// ─────────────────────────────────────────
(function showPageSplash() {
    const p = window.location.pathname;
    const onIndex = p.endsWith('index.html') || p === '/' || p.endsWith('/gymm/') || p.endsWith('\\gymm\\') 
                   || p.endsWith('forgot_password.html') || p.endsWith('update_password.html');
    if (onIndex) return;
    const splash = document.createElement('div');
    splash.id = 'page-splash';
    splash.innerHTML = '<div style="position:relative;width:90px;height:90px;"><div class="ps-ring"></div><div class="ps-logo-wrap"><span class="ps-logo-text">PURE</span></div></div><div class="ps-bar-wrap"><div class="ps-bar-fill"></div></div>';
    if (document.body) document.body.appendChild(splash);
    setTimeout(() => {
        splash.classList.add('ps-hidden');
        setTimeout(() => splash.parentNode && splash.parentNode.removeChild(splash), 600);
    }, 1000);
})();

// ─────────────────────────────────────────
//  GLOBAL TABLE HANDLER (ROBUST SEARCH & PAGINATION)
// ─────────────────────────────────────────
class TableManager {
    constructor(tableName, renderRow, selectQuery = '*') {
        this.tableName = tableName;
        this.renderRow = renderRow;
        this.selectQuery = selectQuery;
        this.allData = [];
        this.filteredData = [];
        this.currentPage = 1;
        this.pageSize = 10;
        this.init();
    }

    async init() {
        // Try with ordering first
        let { data, error } = await supabaseClient.from(this.tableName).select(this.selectQuery).order('created_at', { ascending: false });
        
        // Fallback if created_at doesn't exist
        if (error) { 
            console.warn("Order by created_at failed, trying without order:", error.message);
            const retry = await supabaseClient.from(this.tableName).select(this.selectQuery);
            data = retry.data;
            error = retry.error;
        }

        if (error) { console.error("Fetch error:", error); return; }
        this.allData = data || [];
        this.filteredData = [...this.allData];
        this.currentPage = 1;
        this.setupListeners();
        this.render();
        
        // Custom event for when data is loaded (useful for total calculation)
        document.dispatchEvent(new CustomEvent('tableDataLoaded', { detail: { tableName: this.tableName, data: this.allData } }));
    }

    setupListeners() {
        const searchInput = document.querySelector('.equipment-search-input');
        if (searchInput) {
            searchInput.oninput = (e) => {
                const term = e.target.value.toLowerCase().trim();
                this.filteredData = this.allData.filter(item => {
                    return Object.values(item).some(val => String(val).toLowerCase().includes(term));
                });
                this.currentPage = 1;
                this.render();
            };
        }

        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        if (prevBtn) prevBtn.onclick = () => { if (this.currentPage > 1) { this.currentPage--; this.render(); } };
        if (nextBtn) nextBtn.onclick = () => { if (this.currentPage < this.totalPages) { this.currentPage++; this.render(); } };

        const select = document.querySelector('.entities-select');
        if (select) {
            select.onchange = (e) => {
                this.pageSize = parseInt(e.target.value);
                this.currentPage = 1;
                this.render();
            };
        }
    }

    get totalPages() { return Math.ceil(this.filteredData.length / this.pageSize) || 1; }

    render() {
        const tbody = document.querySelector('.equipment-table tbody');
        if (!tbody) return;

        const start = (this.currentPage - 1) * this.pageSize;
        const end = start + this.pageSize;
        const pageData = this.filteredData.slice(start, end);

        if (pageData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:2rem; color:#1a1a5e;">No data found.</td></tr>';
        } else {
            tbody.innerHTML = pageData.map((item, index) => this.renderRow(item, index)).join('');
        }

        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        if (prevBtn) {
            prevBtn.disabled = (this.currentPage === 1);
            prevBtn.style.opacity = prevBtn.disabled ? '0.5' : '1';
        }
        if (nextBtn) {
            nextBtn.disabled = (this.currentPage >= this.totalPages);
            nextBtn.style.opacity = nextBtn.disabled ? '0.5' : '1';
        }
    }
}

// ─────────────────────────────────────────
//  PAGE DETECTION
// ─────────────────────────────────────────
const path = window.location.pathname;
const isIndexPage = path.includes('index.html') || path === '/' || path.endsWith('/gymm/') || path.endsWith('\\gymm\\');
const isDashboardPage = path.includes('dashboard.html');
const isViewMembersPage = path.includes('view_members.html');
const isPlansPage = path.includes('plans.html');
const isCoachesPage = path.includes('coaches.html');
const isInventoryPage = path.includes('inventory.html');
const isRegistrationPage = path.includes('member_registration.html');
const isPaymentPage = path.includes('payment.html');
const isReportPage = path.includes('report.html');
const isAdminProfilePage = path.includes('admin_profile.html');
const isRegisterPage = path.includes('register.html');
const isForgotPasswordPage = path.includes('forgot_password.html');
const isUpdatePasswordPage = path.includes('update_password.html');

document.addEventListener('DOMContentLoaded', async () => {
    // Get Current User
    const { data: { user } } = await supabaseClient.auth.getUser();

    // ── AUTH REDIRECTION LOGIC ──
    const isGuestPage = isIndexPage || isRegisterPage || isForgotPasswordPage || isUpdatePasswordPage;
    
    if (user && isIndexPage) {
        window.location.href = 'dashboard.html';
        return;
    }

    if (!user && !isGuestPage) {
        window.location.href = 'index.html';
        return;
    }

    // Update Global Sidebar Profile
    if (user) {
        const uName = user.user_metadata?.username || user.email.split('@')[0];
        document.querySelectorAll('.admin-name').forEach(el => el.textContent = uName);
        document.querySelectorAll('.admin-email').forEach(el => el.textContent = user.email);
        
        const welcomeSpan = document.querySelector('.welcome-text h2 span');
        if (welcomeSpan) welcomeSpan.textContent = uName;
    }

    const mainContent = document.getElementById('main-content') || document.querySelector('.main-content');
    if (mainContent) mainContent.classList.add('show');

    // Sidebar Highlight
    const navItems = document.querySelectorAll('.sidebar-nav li');
    const currentFile = path.split('/').pop() || 'dashboard.html';
    navItems.forEach(li => {
        if ((li.getAttribute('onclick') || '').includes(currentFile)) {
            navItems.forEach(item => item.classList.remove('active'));
            li.classList.add('active');
        }
    });

    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.onclick = () => {
            sidebar.classList.toggle('collapsed');
            document.querySelector('.main-content')?.classList.toggle('collapsed-sidebar');
        };
    }

    // ── NOTIFICATION SYSTEM ──
    const notifBell = document.getElementById('bell-trigger');
    const notifPanel = document.getElementById('notif-panel');
    const notifList = document.getElementById('notif-list');
    const notifDot = document.querySelector('.notif-dot');
    const clearNotifs = document.getElementById('clear-notifs');

    const getNotifications = () => JSON.parse(localStorage.getItem('pure_notifications') || '[]');
    const saveNotifications = (notifs) => localStorage.setItem('pure_notifications', JSON.stringify(notifs));

    const renderNotifications = () => {
        const notifs = getNotifications();
        if (!notifList) return;

        if (notifs.length === 0) {
            notifList.innerHTML = '<div class="notif-empty">No new notifications</div>';
            notifDot?.classList.remove('active');
        } else {
            const unread = notifs.filter(n => !n.read).length;
            if (unread > 0) notifDot?.classList.add('active');
            else notifDot?.classList.remove('active');

            notifList.innerHTML = notifs.map((n, i) => `
                <div class="notif-item" data-index="${i}">
                    <div class="notif-icon">
                        <ion-icon name="${n.type === 'payment' ? 'card-outline' : n.type === 'member' ? 'person-add-outline' : 'information-circle-outline'}"></ion-icon>
                    </div>
                    <div class="notif-content">
                        <span class="notif-title">${n.title}</span>
                        <span class="notif-desc">${n.message}</span>
                        <span class="notif-time">${n.time}</span>
                    </div>
                </div>
            `).join('');
        }
    };

    const addNotification = (title, message, type = 'info') => {
        const notifs = getNotifications();
        const newNotif = {
            title,
            message,
            type,
            read: false,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        notifs.unshift(newNotif);
        saveNotifications(notifs.slice(0, 20)); // Keep last 20
        renderNotifications();
    };

    if (notifBell) {
        notifBell.onclick = (e) => {
            e.stopPropagation();
            notifPanel?.classList.toggle('show');
            // Mark all as read when opening
            const notifs = getNotifications();
            notifs.forEach(n => n.read = true);
            saveNotifications(notifs);
            renderNotifications();
        };
    }

    if (clearNotifs) {
        clearNotifs.onclick = () => {
            saveNotifications([]);
            renderNotifications();
        };
    }

    document.addEventListener('click', () => notifPanel?.classList.remove('show'));
    renderNotifications();

    // Export to window so other parts of script can use it
    window.addPureNotification = addNotification;

    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.onclick = async (e) => {
            e.preventDefault();
            await supabaseClient.auth.signOut();
            window.location.href = 'index.html';
        };
    }

    // ── INDEX / LOGIN ──
    if (isIndexPage) {
        const splash = document.getElementById('splash-screen');
        const fill = document.querySelector('.progress-fill');
        
        if (splash && fill) {
            // Give a small delay for CSS entrance animations to play
            setTimeout(() => {
                fill.style.width = '100%'; // Trigger progress bar
                
                // Once progress bar finishes (1.5s transition in CSS)
                setTimeout(() => {
                    splash.style.opacity = '0';
                    setTimeout(() => {
                        splash.style.visibility = 'hidden';
                        if (mainContent) mainContent.classList.remove('hidden');
                    }, 1000); // Wait for fade out
                }, 2000); // 1.5s for progress + 0.5s buffer
            }, 800);
        }

        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.onsubmit = async (e) => {
                e.preventDefault();
                const emailInp = document.getElementById('email').value.trim();
                const password = document.getElementById('password').value;
                
                const { data, error } = await supabaseClient.auth.signInWithPassword({ 
                    email: emailInp, 
                    password: password 
                });
                
                if (error) {
                    alert("Gashal Qalad: " + (error.message === 'Invalid login credentials' ? 'Email-ka ama Password-ka ayaa khaldan.' : error.message));
                } else if (data.user) {
                    window.location.href = 'dashboard.html';
                }
            };
        }
    }

    // ── REGISTER ──
    if (isRegisterPage) {
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.onsubmit = async (e) => {
                e.preventDefault();
                const username = document.getElementById('reg-username').value.trim();
                const email = document.getElementById('reg-email').value.trim();
                const password = document.getElementById('reg-password').value;
                const rePassword = document.getElementById('reg-re-password').value;

                if (!password || password !== rePassword) {
                    return alert("Passwords do not match or are empty!");
                }

                const { data, error } = await supabaseClient.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            username: username
                        }
                    }
                });

                if (error) {
                    alert("Registration Error: " + error.message);
                } else {
                    alert("Registration successful! Please check your email for confirmation (if enabled) or proceed to login.");
                    window.location.href = 'index.html';
                }
            };
        }
    }

    // ── FORGOT PASSWORD ──
    if (isForgotPasswordPage) {
        const forgotForm = document.getElementById('forgot-password-form');
        const statusMsg = document.getElementById('status-message');
        const stepEmail = document.getElementById('step-email');
        const stepOtp = document.getElementById('step-otp');
        const verifyBtn = document.getElementById('verify-otp-btn');
        const resendBtn = document.getElementById('resend-code');

        let userEmail = '';

        if (forgotForm) {
            // Step 1: Send OTP to Email
            forgotForm.onsubmit = async (e) => {
                e.preventDefault();
                userEmail = document.getElementById('reset-email').value.trim();
                
                const { error } = await supabaseClient.auth.signInWithOtp({
                    email: userEmail,
                    options: {
                        shouldCreateUser: false // Only for existing users
                    }
                });

                if (error) {
                    if (statusMsg) {
                        statusMsg.style.display = 'block';
                        statusMsg.style.backgroundColor = '#fce4e4';
                        statusMsg.style.color = '#e74c3c';
                        
                        // Handle the case where email doesn't exist
                        if (error.message.includes('Signups not allowed for otp') || error.status === 422) {
                            statusMsg.textContent = "Email-kan laguma helin nidaamka. Fadlan is-diwaangeli marka hore.";
                        } else {
                            statusMsg.textContent = "Error: " + error.message;
                        }
                    }
                } else {
                    stepEmail.style.display = 'none';
                    stepOtp.style.display = 'block';
                    if (statusMsg) {
                        statusMsg.style.display = 'block';
                        statusMsg.style.backgroundColor = '#e8f5e9';
                        statusMsg.style.color = '#2ecc71';
                        statusMsg.textContent = "Code-ka dib-u-dejinta ayaa loo diray email-kaaga.";
                    }
                }
            };

            // Step 2: Verify OTP
            if (verifyBtn) {
                verifyBtn.onclick = async () => {
                    const token = document.getElementById('otp-code').value.trim();
                    if (!token) return alert("Fadlan geli code-ka!");

                    const { error } = await supabaseClient.auth.verifyOtp({
                        email: userEmail,
                        token: token,
                        type: 'email'
                    });

                    if (error) {
                        alert("Code-ka aad galisay waa khalad: " + error.message);
                    } else {
                        // Success! User is now logged in.
                        alert("Code-ka waa sax! Hadda fadlan beddel password-kaaga.");
                        window.location.href = 'update_password.html';
                    }
                };
            }

            // Resend Code
            if (resendBtn) {
                resendBtn.onclick = (e) => {
                    e.preventDefault();
                    stepEmail.style.display = 'block';
                    stepOtp.style.display = 'none';
                    if (statusMsg) statusMsg.style.display = 'none';
                };
            }
        }
    }

    // ── UPDATE PASSWORD ──
    if (isUpdatePasswordPage) {
        const updateForm = document.getElementById('update-password-form');
        const statusMsg = document.getElementById('status-message');

        if (updateForm) {
            updateForm.onsubmit = async (e) => {
                e.preventDefault();
                const newPassword = document.getElementById('new-password').value;
                const confirmPassword = document.getElementById('confirm-password').value;

                if (newPassword !== confirmPassword) {
                    alert("Passwords do not match!");
                    return;
                }

                const { error } = await supabaseClient.auth.updateUser({
                    password: newPassword
                });

                if (statusMsg) {
                    statusMsg.style.display = 'block';
                    if (error) {
                        statusMsg.style.backgroundColor = '#fce4e4';
                        statusMsg.style.color = '#e74c3c';
                        statusMsg.textContent = "Error: " + error.message;
                    } else {
                        statusMsg.style.backgroundColor = '#e8f5e9';
                        statusMsg.style.color = '#2ecc71';
                        statusMsg.textContent = "Password-ka si guul leh ayaa loo beddelay! Hadda waad gali kartaa.";
                        updateForm.style.display = 'none';
                        setTimeout(() => window.location.href = 'index.html', 3000);
                    }
                }
            };
        }
    }

    // ── DASHBOARD ──
    if (isDashboardPage) {
        // --- 1. Dashboard Data Fetching ---
        (async function fetchDashboard() {
            try {
                // Fetch Counts
                const { count: mCount } = await supabaseClient.from('members').select('*', { count: 'exact', head: true });
                const { count: cCount } = await supabaseClient.from('coaches').select('*', { count: 'exact', head: true });
                const { count: invCount } = await supabaseClient.from('inventory').select('*', { count: 'exact', head: true });
                const { data: revData } = await supabaseClient.from('payments').select('amount');
                const totalRev = (revData || []).reduce((sum, p) => sum + Number(p.amount), 0);
                
                // Update Counter Row
                const activeMEl = document.getElementById('stat-active-members');
                if (activeMEl) activeMEl.textContent = mCount || 0;

                const totalCEl = document.getElementById('stat-total-coaches');
                if (totalCEl) totalCEl.textContent = cCount || 0;

                const totalIEl = document.getElementById('stat-inventory-items');
                if (totalIEl) totalIEl.textContent = invCount || 0;

                // Update Header Stats (if they exist in some layouts)
                const headerM = document.querySelector('.stat-card:nth-child(1) h2');
                if (headerM) headerM.textContent = mCount || 0;
                const headerC = document.querySelector('.stat-card:nth-child(2) h2');
                if (headerC) headerC.textContent = cCount || 0;

                // Sales Progress (based on revenue vs a target, e.g., $1000)
                const targetRev = 1000;
                const salesPercent = Math.min(Math.round((totalRev / targetRev) * 100), 100) || 84;
                const salesValEl = document.getElementById('sales-value');
                const salesProgEl = document.getElementById('sales-progress');
                if (salesValEl && salesProgEl) {
                    salesValEl.textContent = `${salesPercent}%`;
                    salesProgEl.style.background = `conic-gradient(#1a1a5e ${salesPercent}%, #e9ecef 0%)`;
                }
                
                // Active Members Table (Last 3)
                const { data: members } = await supabaseClient.from('members').select('*').limit(3).order('created_at', { ascending: false });
                const membersTbody = document.querySelector('.members-table tbody');
                if (membersTbody && members) {
                    membersTbody.innerHTML = members.map(m => {
                        const isExpired = m.date_expiry && new Date(m.date_expiry) < new Date();
                        return `
                        <tr>
                            <td>
                                <div class="member-info">
                                    <div class="avatar-table"></div>
                                    <span>${m.full_name || m.name || '-'}</span>
                                </div>
                            </td>
                            <td>${m.join_date || m.date_join || 'N/A'}</td>
                            <td>${m.date_of_birth || m.date_expiry || 'N/A'}</td>
                            <td><span class="status ${new Date(m.date_expiry || m.date_of_birth) < new Date() ? 'expired' : 'active'}">${new Date(m.date_expiry || m.date_of_birth) < new Date() ? 'Expired' : 'Active'}</span></td>
                        </tr>`;
                    }).join('');
                }

                // Coaches List
                const { data: coaches } = await supabaseClient.from('coaches').select('*').limit(3);
                const coachesList = document.getElementById('dashboard-coaches-list');
                if (coachesList && coaches) {
                    coachesList.innerHTML = coaches.map(c => `
                        <li>
                            <div class="avatar-sm"></div>
                            <span>${c.full_name || c.name || '-'}</span>
                        </li>`).join('');
                }

                // Inventory Summary
                const { data: inventory } = await supabaseClient.from('inventory').select('*').limit(3);
                const invSummary = document.getElementById('dashboard-inventory-summary');
                if (invSummary && inventory) {
                    invSummary.innerHTML = inventory.map(inv => `
                        <div class="inv-item">
                            <div class="inv-info">
                                <span class="inv-name">${inv.item_name || inv.equipment_name}</span>
                                <span class="inv-status-tag" style="color: ${inv.status === 'Active' ? '#2ecc71' : '#e74c3c'}">${inv.status}</span>
                            </div>
                            <span class="inv-qty">${inv.quantity}</span>
                        </div>`).join('');
                }

                // --- Chart: Plan Overview (Connecting Payment and Chart) ---
                const { data: allPayments } = await supabaseClient.from('payments').select('plan_name, plan_id');
                const chartArea = document.getElementById('plan-chart-area');
                
                if (chartArea && allPayments) {
                    // Group payments by plan
                    const planCounts = {};
                    allPayments.forEach(p => {
                        const name = (p.plan_name || p.plan_id) ? String(p.plan_name || p.plan_id).substring(0,8) : 'Other';
                        planCounts[name] = (planCounts[name] || 0) + 1;
                    });

                    const planNames = Object.keys(planCounts);
                    if (planNames.length > 0) {
                        const maxCount = Math.max(...Object.values(planCounts));
                        const yAxis = document.getElementById('chart-y-axis');
                        if (yAxis) {
                            const step = Math.ceil(maxCount / 4) || 1;
                            yAxis.innerHTML = `
                                <span>${step * 4}</span>
                                <span>${step * 3}</span>
                                <span>${step * 2}</span>
                                <span>${step * 1}</span>
                                <span>0</span>
                            `;
                            
                            chartArea.innerHTML = planNames.map(name => {
                                const count = planCounts[name];
                                const heightPercent = (count / (step * 4)) * 100;
                                return `
                                <div class="bar-column">
                                    <div class="bar-track">
                                        <div class="bar-value" style="height: ${heightPercent}%;">
                                            <div class="tooltip-box">${name}<br>count: ${count}</div>
                                        </div>
                                    </div>
                                    <span class="x-label">${name}</span>
                                </div>`;
                            }).join('');
                        }
                    } else {
                        chartArea.innerHTML = '<p style="color:#888; font-size:0.8rem; margin: auto;">No payment data available</p>';
                    }
                }

            } catch (err) {
                console.error("Dashboard fetch error:", err);
            }
        })();

        // --- 2. Calendar Logic ---
        (function initCalendar() {
            const grid = document.getElementById('calendar-grid');
            const monthYear = document.getElementById('calendar-month-year');
            const prevBtn = document.getElementById('prev-month');
            const nextBtn = document.getElementById('next-month');

            if (!grid || !monthYear) return;

            let date = new Date();
            let currentMonth = date.getMonth();
            let currentYear = date.getFullYear();

            const months = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
            ];

            const renderCalendar = () => {
                grid.innerHTML = "";
                monthYear.textContent = `${months[currentMonth]} ${currentYear}`;

                const firstDay = new Date(currentYear, currentMonth, 1).getDay();
                const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
                const prevDaysInMonth = new Date(currentYear, currentMonth, 0).getDate();

                // Fill previous month's days
                for (let i = firstDay; i > 0; i--) {
                    const day = document.createElement("div");
                    day.classList.add("calendar-day", "other-month");
                    day.textContent = prevDaysInMonth - i + 1;
                    grid.appendChild(day);
                }

                // Fill current month's days
                for (let i = 1; i <= daysInMonth; i++) {
                    const day = document.createElement("div");
                    day.classList.add("calendar-day");
                    if (
                        i === new Date().getDate() &&
                        currentMonth === new Date().getMonth() &&
                        currentYear === new Date().getFullYear()
                    ) {
                        day.classList.add("today");
                    }
                    day.textContent = i;
                    grid.appendChild(day);
                }

                // Fill next month's days
                const totalCells = 42; // 6 rows * 7 days
                const nextDays = totalCells - grid.children.length;
                for (let i = 1; i <= nextDays; i++) {
                    const day = document.createElement("div");
                    day.classList.add("calendar-day", "other-month");
                    day.textContent = i;
                    grid.appendChild(day);
                }
            };

            prevBtn.onclick = () => {
                currentMonth--;
                if (currentMonth < 0) {
                    currentMonth = 11;
                    currentYear--;
                }
                renderCalendar();
            };

            nextBtn.onclick = () => {
                currentMonth++;
                if (currentMonth > 11) {
                    currentMonth = 0;
                    currentYear++;
                }
                renderCalendar();
            };

            renderCalendar();
        })();
    }

    // ── PLANS ──
    if (isPlansPage) {
        const pMan = new TableManager('plans', (p) => `
            <tr>
                <td style="color:#1a1a5e;">${p.plan_name}</td>
                <td class="text-center" style="color:#1a1a5e;">${p.duration_days}</td>
                <td class="text-center" style="color:#1a1a5e;">$${p.price}</td>
                <td class="text-center"><button class="eq-edit-btn" data-id="${p.id}" data-name="${p.plan_name}" data-validity="${p.duration_days}" data-amount="${p.price}">Edit</button></td>
            </tr>`
        );
        const f = document.getElementById('plan-form');
        if (f) {
            f.onsubmit = async (e) => {
                e.preventDefault();
                const id = document.getElementById('editing-plan-id').value;
                const pay = { 
                    plan_name: document.getElementById('plan-name').value, 
                    duration_days: parseInt(document.getElementById('plan-validity').value), 
                    price: parseFloat(document.getElementById('plan-amount').value) 
                };
                const hr = id ? await supabaseClient.from('plans').update(pay).eq('id', id) : await supabaseClient.from('plans').insert([pay]);
                if (hr.error) alert(hr.error.message); else { f.reset(); document.getElementById('editing-plan-id').value = ''; document.getElementById('save-plan-btn').textContent = 'Save'; pMan.init(); }
            };
        }
        document.body.addEventListener('click', (e) => {
            if (e.target.classList.contains('eq-edit-btn')) {
                const b = e.target;
                document.getElementById('editing-plan-id').value = b.dataset.id;
                document.getElementById('plan-name').value = b.dataset.name;
                document.getElementById('plan-validity').value = b.dataset.validity;
                document.getElementById('plan-amount').value = b.dataset.amount;
                document.getElementById('save-plan-btn').textContent = 'Update';
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    }

    // ── PAYMENT ──
    if (isPaymentPage) {
        const memberSel = document.getElementById('member-name');
        const planSel = document.getElementById('pay-plan');
        const priceInp = document.getElementById('pay-price');
        
        (async function() {
            // Fetch Plans
            const { data: plans } = await supabaseClient.from('plans').select('*');
            if (plans && planSel) {
                planSel.innerHTML = '<option value="" disabled selected>Select Plan</option>' + 
                    plans.map(p => `<option value="${p.id}" data-price="${p.price}">${p.plan_name}</option>`).join('');
                planSel.onchange = () => { priceInp.value = planSel.options[planSel.selectedIndex].getAttribute('data-price'); };
            }

            // Fetch Members
            const { data: members } = await supabaseClient.from('members').select('id, full_name');
            if (members && memberSel) {
                memberSel.innerHTML = '<option value="" disabled selected>Select Member</option>' + 
                    members.map(m => `<option value="${m.id}">${m.full_name}</option>`).join('');
            }
        })();

        document.getElementById('payment-form').onsubmit = async (e) => {
            e.preventDefault();
            const { error } = await supabaseClient.from('payments').insert([{
                member_id: memberSel.value,
                plan_id: planSel.value,
                amount: parseFloat(priceInp.value),
                payment_date: document.getElementById('date-paid').value
            }]);
            if (error) alert(error.message); else { 
                const selName = memberSel.options[memberSel.selectedIndex].text;
                window.addPureNotification('New Payment', `Payment of $${priceInp.value} recorded for ${selName}`, 'payment');
                alert('Payment Saved!'); 
                window.location.href = 'report.html'; 
            }
        };
    }

    // ── REPORT ──
    if (isReportPage) {
        (async function() {
            // Fetch everything to be safe
            const { data: mData } = await supabaseClient.from('members').select('*');
            const { data: pData } = await supabaseClient.from('plans').select('*');
            
            const mDataMap = {};
            if (mData) {
                mData.forEach(m => {
                    // Map by id
                    const name = m.full_name || m.name || m.email || 'No Name';
                    mDataMap[m.id] = name;
                });
            }
            
            const pDataMap = {};
            if (pData) pData.forEach(p => pDataMap[p.id] = p.plan_name || p.name);

            new TableManager('payments', (p, i) => {
                const rawDate = p.payment_date || p.date_paid || p.created_at;
                const d = rawDate ? new Date(rawDate) : new Date();
                const month = d.toLocaleString('default', { month: 'short' }).toUpperCase();
                
                // Member ID - prefix or generation
                const displayId = p.member_id ? String(p.member_id).substring(0, 8).toUpperCase() : `SFM2023-${i + 1}`;
                
                // Name resolution (Exhaustive search)
                const mName = p.member_name || (p.member_id ? mDataMap[p.member_id] : null) || p.full_name || p.name || 'Unknown';
                
                // Plan resolution
                const plName = p.plan_name || (p.plan_id ? pDataMap[p.plan_id] : null) || '-';
                
                const displayDate = (p.payment_date || p.date_paid || '').split('T')[0] || '-';
                
                return `
                <tr>
                    <td style="color:#1a1a5e; font-weight:600;">${mName}</td>
                    <td style="color:#1a1a5e;">${displayId}</td>
                    <td style="color:#1a1a5e;">${plName}</td>
                    <td style="color:#1a1a5e;">${month}</td>
                    <td style="color:#1a1a5e;">${displayDate}</td>
                    <td style="color:#1a1a5e; font-weight:700;">$${p.amount || 0}</td>
                </tr>`;
            }, '*');
        })();

        document.addEventListener('tableDataLoaded', (e) => {
            if (e.detail.tableName === 'payments') {
                const total = e.detail.data.reduce((sum, p) => sum + Number(p.amount), 0);
                const totalField = document.getElementById('report-total-amount');
                if (totalField) totalField.value = total.toFixed(2);
            }
        });

        const printBtn = document.getElementById('print-report-btn');
        if (printBtn) {
            printBtn.onclick = () => window.print();
        }
    }

    // ── INVENTORY ──
    if (isInventoryPage) {
        const invMan = new TableManager('inventory', (inv) => `
            <tr>
                <td style="color:#1a1a5e;">${inv.item_name || inv.equipment_name}</td>
                <td class="text-center" style="color:#1a1a5e;">${inv.quantity}</td>
                <td style="color:${inv.status === 'Active' ? '#2ecc71' : '#e74c3c'}; font-weight:700;">${inv.status}</td>
                <td class="text-center">
                    <button class="eq-edit-btn inv-edit-trigger" 
                        data-id="${inv.id}" 
                        data-name="${inv.item_name || inv.equipment_name}" 
                        data-qty="${inv.quantity}" 
                        data-status="${inv.status}">
                        Edit
                    </button>
                </td>
            </tr>`
        );

        const addModal = document.getElementById('add-equipment-modal');
        const editModal = document.getElementById('edit-equipment-modal');

        document.getElementById('add-inv-trigger').onclick = () => addModal.style.display = 'flex';
        document.getElementById('close-inv-modal').onclick = () => addModal.style.display = 'none';
        document.getElementById('close-edit-inv-modal').onclick = () => editModal.style.display = 'none';

        document.getElementById('add-equipment-form').onsubmit = async (e) => {
            e.preventDefault();
            const { error } = await supabaseClient.from('inventory').insert([{
                item_name: document.getElementById('inv-name').value,
                quantity: parseInt(document.getElementById('inv-qty').value),
                status: document.getElementById('inv-status').value
            }]);
            if (error) alert(error.message); else { 
                window.addPureNotification('Inventory Updated', `Added ${document.getElementById('inv-name').value} to stock`, 'inventory');
                addModal.style.display = 'none'; 
                e.target.reset(); 
                invMan.init(); 
            }
        };

        document.body.addEventListener('click', (e) => {
            if (e.target.classList.contains('inv-edit-trigger')) {
                const b = e.target;
                document.getElementById('edit-inv-id').value = b.dataset.id;
                document.getElementById('edit-inv-name').value = b.dataset.name;
                document.getElementById('edit-inv-qty').value = b.dataset.qty;
                document.getElementById('edit-inv-status').value = b.dataset.status;
                editModal.style.display = 'flex';
            }
        });

        document.getElementById('edit-equipment-form').onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('edit-inv-id').value;
            const { error } = await supabaseClient.from('inventory').update({
                item_name: document.getElementById('edit-inv-name').value,
                quantity: parseInt(document.getElementById('edit-inv-qty').value),
                status: document.getElementById('edit-inv-status').value
            }).eq('id', id);
            if (error) alert(error.message); else { editModal.style.display = 'none'; invMan.init(); }
        };
    }

    // ── COACHES ──
    if (isCoachesPage) {
        const coachMan = new TableManager('coaches', (c) => `
            <tr>
                <td style="color:#1a1a5e;">${c.full_name || c.name}</td>
                <td style="color:#1a1a5e;">${c.coach_id || '-'}</td>
                <td style="color:#1a1a5e;">${c.phone || c.contact || '-'}</td>
                <td style="color:#1a1a5e;">${c.hire_date || c.date_expiration || '-'}</td>
                <td class="text-center">
                    <button class="eq-edit-btn coach-edit-trigger" 
                        data-id="${c.id}" 
                        data-name="${c.full_name || c.name}" 
                        data-cid="${c.coach_id || ''}" 
                        data-contact="${c.phone || c.contact || ''}" 
                        data-expiry="${c.hire_date || c.date_expiration || ''}">
                        Edit
                    </button>
                </td>
            </tr>`
        );

        const addModal = document.getElementById('add-coach-modal');
        const editModal = document.getElementById('edit-coach-modal');

        document.getElementById('add-coach-trigger').onclick = () => addModal.style.display = 'flex';
        document.getElementById('close-add-modal').onclick = () => addModal.style.display = 'none';
        document.getElementById('close-edit-modal').onclick = () => editModal.style.display = 'none';

        document.getElementById('add-coach-form').onsubmit = async (e) => {
            e.preventDefault();
            const { error } = await supabaseClient.from('coaches').insert([{
                full_name: document.getElementById('c-name').value,
                phone: document.getElementById('c-contact').value,
                hire_date: document.getElementById('c-expiry').value || new Date().toISOString()
            }]);
            if (error) alert(error.message); else { addModal.style.display = 'none'; e.target.reset(); coachMan.init(); }
        };

        document.body.addEventListener('click', (e) => {
            if (e.target.classList.contains('coach-edit-trigger')) {
                const b = e.target;
                document.getElementById('edit-c-db-id').value = b.dataset.id;
                document.getElementById('edit-c-name').value = b.dataset.name;
                document.getElementById('edit-c-id').value = b.dataset.cid;
                document.getElementById('edit-c-contact').value = b.dataset.contact;
                document.getElementById('edit-c-expiry').value = b.dataset.expiry;
                editModal.style.display = 'flex';
            }
        });

        document.getElementById('edit-coach-form').onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('edit-c-db-id').value;
            const { error } = await supabaseClient.from('coaches').update({
                full_name: document.getElementById('edit-c-name').value,
                phone: document.getElementById('edit-c-contact').value,
                hire_date: document.getElementById('edit-c-expiry').value || new Date().toISOString()
            }).eq('id', id);
            if (error) alert(error.message); else { editModal.style.display = 'none'; coachMan.init(); }
        };
    }

    // ── VIEW MEMBERS ──
    if (isViewMembersPage) {
        new TableManager('members', (m, i) => `
            <tr>
                <td style="color:#1a1a5e;">${m.full_name || m.name || '-'}</td>
                <td style="color:#1a1a5e;">PF-${String(i+1).padStart(4,'0')}</td>
                <td style="color:#1a1a5e;">${m.join_date || m.date_join || '-'}</td>
                <td style="color:#1a1a5e;">${m.date_of_birth || m.date_expiry || '-'}</td>
                <td class="text-center"><button class="eq-edit-btn">Edit</button></td>
            </tr>`
        );
    }

    // ── REGISTRATION ──
    if (isRegistrationPage) {
        const rPlan = document.getElementById('reg-plan');
        const rPrice = document.getElementById('reg-price');
        
        if (rPlan && rPrice) {
            const updatePrice = () => {
                const opt = rPlan.options[rPlan.selectedIndex];
                rPrice.value = opt ? (opt.dataset.price || "") : "";
            };
            rPlan.onchange = updatePrice;
            rPlan.oninput = updatePrice; // Extra redundancy

            (async function() {
                const { data, error } = await supabaseClient.from('plans').select('*');
                if (data && !error) {
                    rPlan.innerHTML = '<option value="" disabled selected>Select Plan</option>' + 
                        data.map(p => `<option value="${p.plan_name}" data-price="${p.amount}" data-validity="${p.validity}">${p.plan_name}</option>`).join('');
                }
            })();
        }

        const regForm = document.getElementById('member-registration-form');
        if (regForm) {
            regForm.onsubmit = async (e) => {
                e.preventDefault();
                const opt = rPlan.options[rPlan.selectedIndex];
                if (!opt || !rPlan.value) return alert("Fadlan dooro Plan!");

                const val = parseInt(opt.getAttribute('data-validity')) || 30;
                const join = document.getElementById('reg-date-join').value;
                const exp = new Date(join); 
                exp.setDate(exp.getDate() + val);
                
                const { error } = await supabaseClient.from('members').insert([{
                    full_name: document.getElementById('reg-name').value, 
                    email: document.getElementById('reg-email').value, 
                    phone: document.getElementById('reg-contact').value,
                    plan_id: rPlan.value, 
                    join_date: join, 
                    date_of_birth: exp.toISOString().split('T')[0]
                }]);

                if (!error) { 
                    window.addPureNotification('New Member', `${document.getElementById('reg-name').value} has joined with ${rPlan.value} plan`, 'member');
                    alert('Guul! Xubinta cusub waa la diwaangeliyay.'); 
                    window.location.href = 'view_members.html'; 
                } else {
                    alert("Khalad baa dhacay: " + error.message);
                }
            };
        }
    }

    // ── ADMIN PROFILE ──
    if (isAdminProfilePage && user) {
        const u = user.user_metadata;
        const dispUser = document.getElementById('display-username');
        const dispCont = document.getElementById('display-contact');
        const dispEmail = document.getElementById('display-email');

        if (dispUser) dispUser.textContent = u?.username || user.email.split('@')[0];
        if (dispCont) dispCont.textContent = u?.contact || 'Not set';
        if (dispEmail) dispEmail.textContent = user.email;

        // Fill form
        const inUser = document.getElementById('admin-username');
        const inCont = document.getElementById('admin-contact');
        const inEmail = document.getElementById('admin-email');

        if (inUser) inUser.value = u?.username || '';
        if (inCont) inCont.value = u?.contact || '';
        if (inEmail) inEmail.value = user.email;

        // Update Info
        const infoForm = document.getElementById('update-info-form');
        if (infoForm) {
            infoForm.onsubmit = async (e) => {
                e.preventDefault();
                const { error } = await supabaseClient.auth.updateUser({
                    data: {
                        username: inUser.value,
                        contact: inCont.value
                    }
                });
                if (error) alert(error.message); else { alert('Profile Updated!'); location.reload(); }
            };
        }

        // Update Password
        const passForm = document.getElementById('update-password-form');
        if (passForm) {
            passForm.onsubmit = async (e) => {
                e.preventDefault();
                const newPass = document.getElementById('admin-new-password').value;
                const confPass = document.getElementById('admin-confirm-password').value;
                if (newPass !== confPass) return alert('Passwords do not match!');

                const { error } = await supabaseClient.auth.updateUser({ password: newPass });
                if (error) alert(error.message); else { alert('Password Changed!'); e.target.reset(); }
            };
        }

        // Register New Admin
        const regBtn = document.getElementById('register-admin-account-btn');
        if (regBtn) {
            regBtn.onclick = async () => {
                const email = prompt("Enter new admin email:");
                const pass = prompt("Enter new admin password:");
                if (email && pass) {
                    const { error } = await supabaseClient.auth.signUp({ email, password: pass });
                    if (error) alert(error.message); else alert('Admin registered!');
                }
            };
        }
    }

    // ── GLOBAL AI ASSISTANT (Works on all pages) ──
    (function initGlobalAI() {
        const aiBtn = document.getElementById('ai-insights-btn');
        const aiPanel = document.getElementById('ai-assistant-panel');
        const closeBtn = document.getElementById('close-ai-panel');
        const speakBtn = document.getElementById('ai-speak-btn');
        const summaryText = document.getElementById('ai-summary-text');
        
        if (!aiPanel) return;

        // Simple Gender Detection Heuristic
        const detectGender = (name) => {
            const femaleNames = ['sarah', 'mary', 'fatuma', 'amina', 'asha', 'hani', 'zamzam', 'leyla', 'sahra', 'deeqa', 'fathi', 'idil', 'khadra', 'muna', 'nasra', 'nimco', 'ubah', 'sacdiya'];
            const n = name.toLowerCase().trim();
            return femaleNames.some(fn => n.includes(fn)) ? 'female' : 'male';
        };

        const speakText = (text, gender = 'male') => {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            const voices = window.speechSynthesis.getVoices();
            
            let selectedVoice;
            if (gender === 'female') {
                // Priority: Female English Voices
                selectedVoice = voices.find(v => (v.name.toLowerCase().includes('female') || v.name.includes('Zira') || v.name.includes('Google US English')) && v.lang.startsWith('en')) ||
                                voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('female')) ||
                                voices.find(v => v.lang.startsWith('en'));
                utterance.pitch = 1.1; // Slightly higher for female
            } else {
                // Priority: Male English Voices
                selectedVoice = voices.find(v => (v.name.toLowerCase().includes('male') || v.name.includes('David') || v.name.includes('Mark')) && v.lang.startsWith('en')) ||
                                 voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) ||
                                 voices.find(v => v.lang.startsWith('en'));
                utterance.pitch = 0.85; // Lower for male
            }

            if (selectedVoice) utterance.voice = selectedVoice;
            utterance.lang = 'en-US';
            utterance.rate = 0.95; 
            window.speechSynthesis.speak(utterance);
            return utterance;
        };

        const analyzePage = async (autoOpen = false) => {
            if (autoOpen) aiPanel.style.display = 'flex';
            summaryText.textContent = "Analyzing system...";
            
            try {
                // Get User Info for Personalized Welcome
                const { data: { user } } = await supabaseClient.auth.getUser();
                let rawName = user?.user_metadata?.username || user?.email?.split('@')[0] || "Admin";
                
                // Clean name: remove dots, numbers, and capitalize
                const userName = rawName.replace(/[._0-9]/g, ' ').trim()
                                       .split(' ')
                                       .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                                       .join(' ');

                const gender = detectGender(userName);
                const greeting = gender === 'female' ? `Hello Mrs. ` : `Hello Sir. `;

                let narrative = "";
                const fullPath = window.location.href;
                const fileName = fullPath.split('/').pop() || 'index.html';

                if (fileName.includes('dashboard.html')) {
                    const [{ count: m }, { count: c }, { data: p }] = await Promise.all([
                        supabaseClient.from('members').select('*', { count: 'exact', head: true }),
                        supabaseClient.from('coaches').select('*', { count: 'exact', head: true }),
                        supabaseClient.from('payments').select('amount')
                    ]);
                    const rev = p?.reduce((s, x) => s + Number(x.amount), 0) || 0;
                    narrative = `${greeting} You are now on your Dashboard. You have ${m} active members, ${c} coaches, and your gym has generated ${rev} dollars in revenue.`;
                } 
                else if (fileName.includes('inventory.html')) {
                    const { data: inv } = await supabaseClient.from('inventory').select('*');
                    const low = inv?.filter(i => i.quantity < 5).length || 0;
                    narrative = `${greeting} This is your Inventory. You have ${inv?.length || 0} equipment items. ${low > 0 ? 'Note that ' + low + ' items are low on stock.' : 'All stock levels are healthy.'}`;
                }
                else if (fileName.includes('plans.html')) {
                    const { data: plans } = await supabaseClient.from('plans').select('*');
                    narrative = `${greeting} You are viewing the Gym Plans. There are ${plans?.length || 0} active plans available.`;
                }
                else if (fileName.includes('payment.html')) {
                    narrative = `${greeting} This is the Payment portal. Record all membership transactions here.`;
                }
                else if (fileName.includes('view_members.html')) {
                    const { count: m } = await supabaseClient.from('members').select('*', { count: 'exact', head: true });
                    narrative = `${greeting} You are looking at the Member list. There are ${m} registered members.`;
                }
                else if (fileName.includes('coaches.html')) {
                    const { count: c } = await supabaseClient.from('coaches').select('*', { count: 'exact', head: true });
                    narrative = `${greeting} You are in the Coaches section, managing ${c} professional coaches.`;
                }
                else if (fileName.includes('report.html')) {
                    const { data: p } = await supabaseClient.from('payments').select('amount');
                    const rev = p?.reduce((s, x) => s + Number(x.amount), 0) || 0;
                    narrative = `${greeting} Here is your Financial Report. Total revenue is ${rev} dollars.`;
                }
                else if (fileName.includes('admin_profile.html')) {
                    narrative = `${greeting} This is your Admin profile settings.`;
                }
                else if (fileName.includes('member_registration.html')) {
                    narrative = `${greeting} New Member Registration is ready.`;
                }
                else {
                    narrative = `${greeting} Welcome to Pure Fitness System. How can I help you?`;
                }

                summaryText.textContent = narrative;
                document.querySelector('.ai-status span').textContent = "Analysis Complete";
                document.querySelector('.pulse-ring').style.background = "#2ecc71";

                if (autoOpen) speakText(narrative, gender);

            } catch (err) {
                summaryText.textContent = "Database connection error.";
                console.error(err);
            }
        };

        if (aiBtn) aiBtn.onclick = () => analyzePage(true);

        closeBtn.onclick = () => {
            aiPanel.style.display = 'none';
            window.speechSynthesis.cancel();
            if (speakBtn) speakBtn.classList.remove('speaking');
        };

        if (speakBtn) {
            speakBtn.onclick = async () => {
                if (window.speechSynthesis.speaking) {
                    window.speechSynthesis.cancel();
                    speakBtn.classList.remove('speaking');
                    return;
                }
                const { data: { user } } = await supabaseClient.auth.getUser();
                const userName = user?.user_metadata?.username || user?.email?.split('@')[0] || "Admin";
                const gender = detectGender(userName);
                
                const utt = speakText(summaryText.textContent, gender);
                utt.onstart = () => speakBtn.classList.add('speaking');
                utt.onend = () => speakBtn.classList.remove('speaking');
            };
        }

        // Trigger voice loading and start analysis
        window.speechSynthesis.getVoices();
        setTimeout(() => analyzePage(true), 1500);
    })();
});
