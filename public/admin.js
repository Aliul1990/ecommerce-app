let password = '', products = [], editing = null;
const call = (url, method, body) => api(url, method, body, { 'x-admin-password': encodeURIComponent(password) });
const states = { new: 'নতুন', confirmed: 'নিশ্চিত', shipped: 'পাঠানো হয়েছে', delivered: 'ডেলিভারি সম্পন্ন', cancelled: 'বাতিল' };
const form = $('#pform');

async function load() {
  const orders = await call('/api/admin/orders');
  products = await api('/api/products');
  $('#list').innerHTML = products.map(p => `<div class="row"><span>${esc(p.name)} | ${taka(p.price)} | স্টক ${p.stock}</span><span><button data-edit="${p._id}">সম্পাদনা</button> <button data-del="${p._id}">মুছুন</button></span></div>`).join('');
  $('#orders').innerHTML = orders.map(o => `<div class="row"><span><b>${o._id.slice(-6).toUpperCase()}</b> ${esc(o.name)}, ${esc(o.phone)}<br>${esc(o.address)}<br>
    ${o.items.map(i => `${esc(i.name)} × ${i.qty}`).join(', ')}<br>${taka(o.total)}, ${o.payment === 'bkash' ? 'বিকাশ TrxID: ' + esc(o.trxId) : 'ক্যাশ অন ডেলিভারি'}<br><small>${new Date(o.createdAt).toLocaleString('bn-BD')}</small></span>
    <select data-order="${o._id}" ${o.status === 'cancelled' ? 'disabled' : ''}>${Object.entries(states).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`).join('') || '<p>এখনো কোনো অর্ডার নেই।</p>';
}
const run = fn => fn().catch(e => alert(e.message));
$('#login').onsubmit = e => {
  e.preventDefault();
  password = e.target.password.value;
  run(async () => { await load(); $('#login').hidden = true; $('#panel').hidden = false; });
};
$('#reload').onclick = () => run(load);
form.onreset = () => editing = null;
form.onsubmit = e => {
  e.preventDefault();
  run(async () => {
    const data = Object.fromEntries(new FormData(form));
    delete data.file;
    data.category ||= 'অন্যান্য';
    const file = form.file.files[0];
    if (file) {
      if (file.size > 700000) throw new Error('ছবি ৭০০ KB-এর ছোট হতে হবে');
      data.photo = await new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(file); });
    }
    await call('/api/admin/products' + (editing ? '/' + editing : ''), editing ? 'PUT' : 'POST', data);
    form.reset(); await load(); alert('সেভ হয়েছে');
  });
};
document.onclick = e => {
  const { edit, del } = e.target.dataset;
  if (edit) {
    const p = products.find(x => x._id === edit);
    form.reset(); editing = edit;
    for (const k of ['name', 'price', 'stock', 'category', 'description']) form[k].value = p[k] ?? '';
    form.scrollIntoView();
  }
  if (del && confirm('পণ্যটি মুছবেন?')) run(async () => { await call('/api/admin/products/' + del, 'DELETE'); await load(); });
};
document.onchange = e => {
  const id = e.target.dataset.order;
  if (id) run(async () => { try { await call('/api/admin/orders/' + id, 'PUT', { status: e.target.value }); } finally { await load(); } });
};
