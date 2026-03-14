const fs = require('fs');
let s = fs.readFileSync('script.js', 'utf8');

// Dashboard Active Members Table
s = s.replace(/\$\{m\.name\}/g, '${m.full_name || m.name || \'-\'}');
s = s.replace(/\$\{m\.date_join \|\| 'N\/A'\}/g, '${m.join_date || m.date_join || \'N/A\'}');
s = s.replace(/\$\{m\.date_expiry \|\| 'N\/A'\}/g, '${m.date_of_birth || m.date_expiry || \'N/A\'}');

// Dashboard Coaches List
s = s.replace(/\$\{c\.name\}/g, '${c.full_name || c.name}');

// Dashboard Inventory Summary
s = s.replace(/\$\{inv\.equipment_name\}/g, '${inv.item_name || inv.equipment_name}');

// Payments Chart 
s = s.replace(/const \{ data: allPayments \} = await supabaseClient\.from\('payments'\)\.select\('plan_name'\);/g, "const { data: allPayments } = await supabaseClient.from('payments').select('plan_name, plan_id');");
s = s.replace(/const name = p\.plan_name \|\| 'Other';/g, "const name = (p.plan_name || p.plan_id) ? String(p.plan_name || p.plan_id).substring(0,8) : 'Other';");

// Payment Form (planSel.value -> sending plan_id not name)
s = s.replace(/data\.map\(p => `<option value="\$\{p\.plan_name\}" data-price="\$\{p\.price\}"/g, 'data.map(p => `<option value="${p.id}" data-price="${p.price}"');
s = s.replace(/plan_name: planSel\.value,/g, 'plan_id: planSel.value,');
s = s.replace(/member_name: document\.getElementById\('member-name'\)\.value,/g, '// removed member_name since db expects member_id uuid');
s = s.replace(/date_paid: document\.getElementById\('date-paid'\)\.value/g, 'payment_date: document.getElementById(\'date-paid\').value');

// Inventory Table & Model
s = s.replace(/equipment_name: document\.getElementById\('inv-name'\)\.value/g, 'item_name: document.getElementById(\'inv-name\').value');
s = s.replace(/equipment_name: document\.getElementById\('edit-inv-name'\)\.value/g, 'item_name: document.getElementById(\'edit-inv-name\').value');

// Coaches Table & Model
s = s.replace(/\$\{c\.contact \|\| '-'\}/g, '${c.phone || c.contact || \'-\'}');
s = s.replace(/\$\{c\.date_expiration \|\| '-'\}/g, '${c.hire_date || c.date_expiration || \'-\'}');
s = s.replace(/data-contact="\$\{c\.contact \|\| ''\}"/g, 'data-contact="${c.phone || c.contact || \'\'}"');
s = s.replace(/data-expiry="\$\{c\.date_expiration \|\| ''\}"/g, 'data-expiry="${c.hire_date || c.date_expiration || \'\'}"');
s = s.replace(/name: document\.getElementById\('c-name'\)\.value,/g, 'full_name: document.getElementById(\'c-name\').value,');
s = s.replace(/name: document\.getElementById\('edit-c-name'\)\.value,/g, 'full_name: document.getElementById(\'edit-c-name\').value,');
s = s.replace(/coach_id: document\.getElementById\('c-id'\)\.value,/g, '// coach_id removed');
s = s.replace(/coach_id: document\.getElementById\('edit-c-id'\)\.value,/g, '// coach_id removed');
s = s.replace(/contact: document\.getElementById\('c-contact'\)\.value,/g, 'phone: document.getElementById(\'c-contact\').value,');
s = s.replace(/contact: document\.getElementById\('edit-c-contact'\)\.value,/g, 'phone: document.getElementById(\'edit-c-contact\').value,');
s = s.replace(/date_expiration: document\.getElementById\('c-expiry'\)\.value/g, 'hire_date: document.getElementById(\'c-expiry\').value || new Date().toISOString()');
s = s.replace(/date_expiration: document\.getElementById\('edit-c-expiry'\)\.value/g, 'hire_date: document.getElementById(\'edit-c-expiry\').value || new Date().toISOString()');

// View Members
s = s.replace(/data\.map\(p => `<option value="\$\{p\.plan_name\}" data-price="\$\{p\.price\}" data-validity="\$\{p\.duration_days\}"/g, 'data.map(p => `<option value="${p.id}" data-price="${p.price}" data-validity="${p.duration_days}"');
s = s.replace(/name: document\.getElementById\('reg-name'\)\.value/g, 'full_name: document.getElementById(\'reg-name\').value');
s = s.replace(/contact: document\.getElementById\('reg-contact'\)\.value/g, 'phone: document.getElementById(\'reg-contact\').value');
s = s.replace(/plan: rPlan\.value,/g, 'plan_id: rPlan.value,');
s = s.replace(/price: parseFloat\(rPrice\.value\),/g, '// price removed');
s = s.replace(/date_join: join,/g, 'join_date: join,');
s = s.replace(/date_expiry: exp\.toISOString\(\)\.split\('T'\)\[0\]/g, 'date_of_birth: exp.toISOString().split(\'T\')[0]');

// Reports
s = s.replace(/const d = new Date\(p\.date_paid\);/g, 'const d = new Date(p.payment_date || p.date_paid);');
s = s.replace(/<td>\$\{p\.member_name\}<\/td>/g, '<td>${p.member_id || p.member_name || \'Unknown\'}</td>');
s = s.replace(/<td>\$\{p\.date_paid\}<\/td>/g, '<td>${p.payment_date || p.date_paid}</td>');

fs.writeFileSync('script.js', s);
console.log('Done!');
