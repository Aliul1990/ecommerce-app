let products = [], config, cart = {};
try { cart = JSON.parse(localStorage.getItem('cart')) || {}; } catch {}
const find = id => products.find(p => p._id === id);
const form = $('#checkout');

function show() {
  const q = $('#search').value.toLowerCase(), c = $('#cat').value;
  $('#products').innerHTML = products.filter(p => (!c || p.category === c) && p.name.toLowerCase().includes(q)).map(p => `
    <article class="product">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : '<div class="noimg"></div>'}
    <div class="info"><strong>${esc(p.name)}</strong><small>${esc(p.description)}</small><span class="price">${taka(p.price)}</span>
    <button class="primary" data-add="${p._id}" ${p.stock > 0 ? '' : 'disabled'}>${p.stock > 0 ? 'কার্টে যোগ করুন' : 'স্টক শেষ'}</button></div></article>`).join('') || 'কোনো পণ্য পাওয়া যায়নি';
}
function showCart() {
  for (const id in cart) {
    const p = find(id);
    if (!p || p.stock < 1) delete cart[id];
    else cart[id] = Math.min(cart[id], p.stock, 100);
  }
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch {}
  const list = Object.entries(cart);
  $('#count').textContent = list.reduce((s, [, n]) => s + n, 0);
  $('#items').innerHTML = list.map(([id, n]) => `<div class="row"><span>${esc(find(id).name)}<br>${taka(find(id).price * n)}</span>
    <span><button data-id="${id}" data-d="-1" aria-label="কমান">−</button> ${n} <button data-id="${id}" data-d="1" aria-label="বাড়ান">+</button></span></div>`).join('') || '<p>কার্ট খালি। পণ্য যোগ করুন।</p>';
  form.hidden = !list.length;
  $('#total').textContent = 'মোট: ' + taka(list.reduce((s, [id, n]) => s + find(id).price * n, config.delivery[form.area.value])) + ' (ডেলিভারিসহ)';
  $('#bk').hidden = form.payment.value !== 'bkash';
}
async function load() {
  [config, products] = await Promise.all([api('/api/config'), api('/api/products')]);
  document.title = $('#shop').textContent = config.shop;
  $('#cat').innerHTML = '<option value="">সব ক্যাটাগরি</option>' + [...new Set(products.map(p => p.category))].map(c => `<option>${esc(c)}</option>`).join('');
  if (config.bkash && !form.payment.options[1]) form.payment.add(new Option('বিকাশ (Send Money)', 'bkash'));
  $('#bkinfo').textContent = `${config.bkash} নম্বরে মোট টাকা Send Money করে TrxID লিখুন।`;
  show(); showCart();
}
$('#search').oninput = $('#cat').onchange = show;
$('#open').onclick = () => { $('#msg').textContent = ''; $('#cart').showModal(); };
$('#close').onclick = () => $('#cart').close();
form.onchange = showCart;
document.onclick = e => {
  const { add, id, d } = e.target.dataset;
  if (add) cart[add] = (cart[add] || 0) + 1;
  else if (id) { cart[id] += Number(d); if (cart[id] < 1) delete cart[id]; }
  else return;
  showCart();
};
form.onsubmit = async e => {
  e.preventDefault();
  const button = form.querySelector('button'); button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(form));
    data.phone = data.phone.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[\s-]/g, '').replace(/^\+?88/, '');
    data.items = Object.entries(cart).map(([id, qty]) => ({ id, qty }));
    const o = await api('/api/orders', 'POST', data);
    cart = {}; form.reset(); await load();
    $('#msg').textContent = `অর্ডার হয়েছে। অর্ডার নম্বর ${o.id}, মোট ${taka(o.total)}।`;
  } catch (err) { $('#msg').textContent = err.message; }
  button.disabled = false;
};
load().catch(() => $('#products').textContent = 'পণ্য লোড হয়নি। পেজটি রিফ্রেশ করুন।');
