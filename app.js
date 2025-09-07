// --- Datos base ---
const defaultMenu = [
  {cat:'Parrilla', nombre:'Choripán', precio:5000},
  {cat:'Parrilla', nombre:'Anticucho de vacuno', precio:9000},
  {cat:'Parrilla', nombre:'Anticucho de cerdo', precio:6000},
  {cat:'Parrilla', nombre:'Costillar', precio:20000},
  {cat:'Parrilla', nombre:'Chuletas', precio:15000},
  {cat:'Empanadas', nombre:'Empanada de pino', precio:5000},
  {cat:'Empanadas', nombre:'Empanada de queso (6u)', precio:12000},
  {cat:'Papitas', nombre:'Papas fritas grandes', precio:8000},
  {cat:'Tablas', nombre:'Chorrillana', precio:20000},
  {cat:'Tablas', nombre:'Salchipapas', precio:15000},
  {cat:'Bebidas', nombre:'Gaseosa lata', precio:2500},
  {cat:'Bebidas', nombre:'Agua mineral', precio:3000},
  {cat:'Bebidas', nombre:'Cerveza', precio:3000},
  {cat:'Tragos', nombre:'Piscola vaso', precio:4500},
  {cat:'Tragos', nombre:'Terremoto niño', precio:5000},
];

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const STORAGE_KEY = 'restoMesas_v1';
const state = {
  mesas: 12,
  pedidos: {}, // mesaId -> {items:[{nombre,precio,cant}], estado, desc, prop}
  menu: [],
  mesaSeleccionada: null,
};

// --- Utiles ---
const fmt = n => '$' + n.toLocaleString('es-CL');

function load() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  state.mesas = saved.mesas || 12;
  state.pedidos = saved.pedidos || {};
  state.menu = saved.menu || defaultMenu;
  $('#numMesas').value = state.mesas;
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    mesas: state.mesas,
    pedidos: state.pedidos,
    menu: state.menu,
  }));
  renderMesas();
}

function resetAll() {
  if(!confirm('Esto borrará todos los pedidos y menú personalizado. ¿Continuar?')) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

// --- Mesas ---
function renderMesas() {
  const c = $('#mesas'); c.innerHTML = '';
  for(let i=1;i<=state.mesas;i++){
    const p = state.pedidos[i];
    const div = document.createElement('div');
    div.className = 'mesa ' + (p ? 'ocupada' : '');
    if(p && p.estado==='Para cobrar') div.classList.add('cobrar');
    div.innerHTML = `<h3>Mesa ${i}</h3>
      <div class="badge">${p ? p.estado || 'Abierto' : 'Libre'}</div>
      <div>${p ? fmt(totalPedido(p).total) : ''}</div>`;
    div.onclick = ()=> abrirMesa(i);
    c.appendChild(div);
  }
}

// --- Menú ---
function renderMenu(filter=''){
  const wrap = $('#menuCategorias'); wrap.innerHTML = '';
  const cats = [...new Set(state.menu.map(m=>m.cat))];
  cats.forEach(cat => {
    const box = document.createElement('div');
    box.className = 'categoria';
    box.innerHTML = `<h3>${cat}</h3><div class='grid-items'></div>`;
    const grid = box.querySelector('.grid-items');
    state.menu.filter(m => m.cat===cat && m.nombre.toLowerCase().includes(filter.toLowerCase()))
      .forEach(m => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `<div class='line'><strong>${m.nombre}</strong><span>${fmt(m.precio)}</span></div>
                          <button>Agregar</button>`;
        card.querySelector('button').onclick = () => addItemMesa(m);
        grid.appendChild(card);
      });
    wrap.appendChild(box);
  });
}

// --- Pedido ---
function abrirMesa(n){
  state.mesaSeleccionada = n;
  $('#mesaActual').textContent = 'Mesa ' + n;
  if(!state.pedidos[n]) state.pedidos[n] = {items:[], estado:'Abierto', desc:0, prop:10};
  const ped = state.pedidos[n];
  $('#estadoPedido').value = ped.estado || 'Abierto';
  $('#descuento').value = ped.desc ?? 0;
  $('#propina').value = ped.prop ?? 10;
  renderPedido();
  save();
}

function addItemMesa(m){
  if(!state.mesaSeleccionada) { alert('Seleccione una mesa.'); return; }
  const ped = state.pedidos[state.mesaSeleccionada];
  const idx = ped.items.findIndex(i => i.nombre===m.nombre);
  if(idx>-1) ped.items[idx].cant += 1;
  else ped.items.push({nombre:m.nombre, precio:m.precio, cant:1});
  renderPedido(); save();
}

function renderPedido(){
  const cont = $('#pedidoItems'); cont.innerHTML = '';
  const ped = state.pedidos[state.mesaSeleccionada];
  if(!ped) { cont.innerHTML = '<em>Seleccione una mesa</em>'; return; }
  const tpl = $('#tplItemPedido').content;
  ped.items.forEach((it,ix)=>{
    const node = document.importNode(tpl, true);
    node.querySelector('.nombre').textContent = it.nombre;
    node.querySelector('.unit').textContent = fmt(it.precio);
    const inp = node.querySelector('.cant'); inp.value = it.cant;
    const suma = node.querySelector('.sum'); suma.textContent = fmt(it.precio*it.cant);
    node.querySelector('.mas').onclick = ()=>{it.cant++; renderPedido(); save();};
    node.querySelector('.menos').onclick = ()=>{it.cant=Math.max(1,it.cant-1); renderPedido(); save();};
    inp.onchange = ()=>{it.cant=Math.max(1,parseInt(inp.value||1)); renderPedido(); save();};
    node.querySelector('.del').onclick = ()=>{ped.items.splice(ix,1); renderPedido(); save();};
    cont.appendChild(node);
  });
  const {subtotal, desc, prop, total} = totalPedido(ped);
  $('#subtotal').textContent = fmt(subtotal);
  $('#montoDesc').textContent = fmt(desc);
  $('#montoProp').textContent = fmt(prop);
  $('#total').textContent = fmt(total);
}

function totalPedido(p){
  const subtotal = p.items.reduce((a,b)=>a + b.precio*b.cant, 0);
  const desc = Math.round(subtotal * (p.desc||0) / 100);
  const base = subtotal - desc;
  const prop = Math.round(base * (p.prop||0) / 100);
  const total = base + prop;
  return {subtotal, desc, prop, total};
}

// --- Eventos UI ---
$('#btnAplicar').onclick = ()=>{
  state.mesas = Math.max(1, parseInt($('#numMesas').value||1));
  save();
};

$('#buscar').oninput = e => renderMenu(e.target.value);

$('#btnGuardar').onclick = ()=>{ 
  const n = state.mesaSeleccionada; if(!n) return;
  const ped = state.pedidos[n];
  ped.estado = $('#estadoPedido').value;
  ped.desc = parseInt($('#descuento').value||0);
  ped.prop = parseInt($('#propina').value||0);
  save();
  alert('Pedido guardado.');
};

$('#btnImprimir').onclick = ()=>{
  const n = state.mesaSeleccionada; if(!n) return;
  const ped = state.pedidos[n];
  const datos = totalPedido(ped);
  const win = window.open('','print');
  win.document.write(`<pre style="font-family:monospace">` +
    `Restó Mesas\nMesa ${n}\nEstado: ${ped.estado}\n\n` +
    ped.items.map(i=>`${i.cant} x ${i.nombre}  ${fmt(i.precio*i.cant)}`).join('\n') +
    `\n\nSubtotal: ${fmt(datos.subtotal)}\nDesc: -${fmt(datos.desc)}\nProp: ${fmt(datos.prop)}\nTOTAL: ${fmt(datos.total)}\n\nGracias!` +
    `</pre>`);
  win.document.close(); win.print(); win.close();
};

$('#btnCerrarMesa').onclick = ()=>{
  const n = state.mesaSeleccionada; if(!n) return;
  if(!confirm('¿Cerrar la mesa y vaciar el pedido?')) return;
  delete state.pedidos[n];
  state.mesaSeleccionada = null;
  $('#mesaActual').textContent = '—';
  $('#pedidoItems').innerHTML = '';
  save();
};

$('#btnReset').onclick = resetAll;

$('#btnNuevaCategoria').onclick = ()=>{
  const cat = prompt('Nombre de la nueva categoría:');
  if(!cat) return;
  if(!state.menu.find(m=>m.cat===cat)) state.menu.push({cat, nombre:`${cat} - ejemplo`, precio:1000});
  renderMenu($('#buscar').value); save();
};

$('#btnNuevoItem').onclick = ()=>{
  const cat = prompt('Categoría del producto:');
  const nombre = prompt('Nombre del producto:');
  const precio = parseInt(prompt('Precio (CLP):')||'0');
  if(!cat || !nombre || !precio) return;
  state.menu.push({cat,nombre,precio});
  renderMenu($('#buscar').value); save();
};

$('#estadoPedido').onchange = ()=>{
  const n = state.mesaSeleccionada; if(!n) return;
  state.pedidos[n].estado = $('#estadoPedido').value;
  save();
};

$('#descuento').onchange = ()=>{
  const n = state.mesaSeleccionada; if(!n) return;
  state.pedidos[n].desc = parseInt($('#descuento').value||0);
  renderPedido(); save();
};

$('#propina').onchange = ()=>{
  const n = state.mesaSeleccionada; if(!n) return;
  state.pedidos[n].prop = parseInt($('#propina').value||0);
  renderPedido(); save();
};

// init
load();
renderMesas();
renderMenu();
