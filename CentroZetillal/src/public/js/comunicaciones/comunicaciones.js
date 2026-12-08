const API = '/api/comunicaciones';
const $ = id => document.getElementById(id);

let comunicaciones = [];
let ninos = [];
let pagina = 1;
let idPorEliminar = null;
let temporizadorMensaje = null;

const svgEditar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
const svgEliminar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

document.addEventListener('DOMContentLoaded', async () => {
    $('btnNueva').addEventListener('click', abrirNuevo);
    $('cerrarModal').addEventListener('click', cerrarModal);
    $('cancelar').addEventListener('click', cerrarModal);
    $('btnActualizar').addEventListener('click', cargarTodo);
    $('buscar').addEventListener('input', () => { pagina = 1; renderTabla(); });
    $('filtroEstado').addEventListener('change', () => { pagina = 1; renderTabla(); });
    $('perPageSelect').addEventListener('change', () => { pagina = 1; renderTabla(); });
    $('formComunicacion').addEventListener('submit', guardar);
    $('formDelete').addEventListener('submit', confirmarEliminar);

    // Cierre de modales: botones data-close, clic fuera y Escape
    document.querySelectorAll('[data-close]').forEach(b => {
        b.addEventListener('click', () => modal(b.dataset.close, false));
    });
    document.querySelectorAll('.modal-backdrop').forEach(m => {
        m.addEventListener('click', e => {
            if (e.target === m) modal(m.id, false);
        });
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-backdrop').forEach(m => modal(m.id, false));
        }
    });

    await cargarTodo();
});

/* ─── Alertas y modales (mismo comportamiento que usuarios) ─── */

function mostrarMensaje(texto, error = false) {
    $('alertSuccess').style.display = 'none';
    $('alertError').style.display = 'none';

    if (!texto) return;

    const sufijo = error ? 'Error' : 'Success';

    $('msg' + sufijo).textContent = texto;
    $('alert' + sufijo).style.display = 'flex';

    clearTimeout(temporizadorMensaje);
    temporizadorMensaje = setTimeout(() => {
        $('alert' + sufijo).style.display = 'none';
    }, 4500);
}

function modal(id, abrir) {
    const el = $(id);

    el.style.display = abrir ? 'flex' : 'none';
    el.setAttribute('aria-hidden', String(!abrir));
}

function boton(texto, clase, fn) {
    const b = document.createElement('button');

    b.type = 'button';
    b.className = clase;
    b.textContent = texto;
    b.addEventListener('click', fn);

    return b;
}

async function api(url, opciones = {}) {
    const respuesta = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...opciones
    });
    const data = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) throw new Error(data.error || 'No fue posible completar la operación.');
    return data;
}

async function cargarTodo() {
    $('tablaBody').innerHTML = '<tr><td colspan="7"><div class="empty-state"><p>Cargando comunicaciones...</p></div></td></tr>';
    try {
        const [lista, listaNinos, stats] = await Promise.all([
            api(API),
            api(`${API}/ninos`),
            api(`${API}/estadisticas`)
        ]);
        comunicaciones = lista;
        ninos = listaNinos;
        $('statTotal').textContent = stats.total;
        $('statPendientes').textContent = stats.pendientes;
        $('statFinalizadas').textContent = stats.enviadas + stats.leidas;
        llenarNinos();
        renderTabla();
    } catch (error) {
        $('tablaBody').innerHTML = `<tr><td colspan="7"><div class="empty-state"><p>${esc(error.message)}</p></div></td></tr>`;
        mostrarMensaje(error.message, true);
    }
}

function llenarNinos(seleccion = '') {
    $('nino').innerHTML = '<option value="">Seleccione un niño</option>' +
        ninos.map(n => `<option value="${esc(n.IDENTIFICACION)}" ${n.IDENTIFICACION === seleccion ? 'selected' : ''}>${esc(n.NOMBRE_COMPLETO || n.IDENTIFICACION)} — ${esc(n.IDENTIFICACION)}</option>`).join('');
}

/* ─── Render de tabla con paginación ─── */

function renderTabla() {
    const buscar = $('buscar').value.trim().toLowerCase();
    const estado = $('filtroEstado').value;
    const filtradas = comunicaciones.filter(c => {
        const texto = [c.NOMBRE_NINO, c.IDENTIFICACION_NINO, c.ASUNTO, c.MENSAJE, c.NOMBRE_DESTINATARIO].join(' ').toLowerCase();
        return (!buscar || texto.includes(buscar)) && (!estado || c.ESTADO === estado);
    });

    const size = Number($('perPageSelect').value);
    const paginas = Math.max(1, Math.ceil(filtradas.length / size));

    pagina = Math.min(pagina, paginas);

    const inicio = (pagina - 1) * size;
    const visibles = filtradas.slice(inicio, inicio + size);

    if (!visibles.length) {
        $('tablaBody').innerHTML = '<tr><td colspan="7"><div class="empty-state"><p>No hay comunicaciones para mostrar.</p></div></td></tr>';
    } else {
        $('tablaBody').innerHTML = visibles.map(c => `
            <tr>
                <td>${esc(c.NOMBRE_NINO || c.IDENTIFICACION_NINO)}</td>
                <td class="celda-asunto">${esc(c.ASUNTO)}</td>
                <td>${esc(c.TIPO)}</td>
                <td>${esc(c.MEDIO)}</td>
                <td>${formatearFecha(c.FECHA_COMUNICACION)}</td>
                <td><span class="status status-${claseEstado(c.ESTADO)}">${esc(c.ESTADO)}</span></td>
                <td class="actions-cell">
                    <button class="btn-action btn-edit" type="button" title="Editar" aria-label="Editar" data-edit="${c._id}">${svgEditar}</button>
                    <button class="btn-action btn-cancelar" type="button" title="Eliminar" aria-label="Eliminar" data-delete="${c._id}">${svgEliminar}</button>
                </td>
            </tr>
        `).join('');

        $('tablaBody').querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editar(b.dataset.edit)));
        $('tablaBody').querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => eliminar(b.dataset.delete)));
    }

    $('paginationInfo').textContent = filtradas.length
        ? `Mostrando ${inicio + 1}–${Math.min(inicio + size, filtradas.length)} de ${filtradas.length}`
        : '0 registros';

    const btns = $('paginationBtns');
    btns.innerHTML = '';

    const prev = boton('‹', 'page-btn', () => { pagina--; renderTabla(); });
    prev.disabled = pagina === 1;
    btns.appendChild(prev);

    btns.appendChild(boton(String(pagina), 'page-btn active', () => {}));

    const next = boton('›', 'page-btn', () => { pagina++; renderTabla(); });
    next.disabled = pagina === paginas;
    btns.appendChild(next);
}

function claseEstado(estado) {
    return estado === 'Leída' ? 'leida' : estado === 'Enviada' ? 'enviada' : 'pendiente';
}

function formatearFecha(fecha) {
    if (!fecha) return '—';
    const d = new Date(fecha);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-CR');
}

function fechaHoy() {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

function abrirModal() {
    modal('modal', true);
}

function cerrarModal() {
    modal('modal', false);
    $('errorFormulario').textContent = '';
}

function abrirNuevo() {
    $('formComunicacion').reset();
    $('comunicacionId').value = '';
    $('modalTitulo').textContent = 'Nueva comunicación';
    $('btnGuardar').textContent = 'Guardar comunicación';
    $('fecha').value = fechaHoy();
    $('estado').value = 'Pendiente';
    llenarNinos();
    abrirModal();
}

async function editar(id) {
    try {
        const c = await api(`${API}/${id}`);
        $('formComunicacion').reset();
        $('comunicacionId').value = c._id;
        $('modalTitulo').textContent = 'Editar comunicación';
        $('btnGuardar').textContent = 'Guardar cambios';
        llenarNinos(c.IDENTIFICACION_NINO);
        $('tipo').value = c.TIPO;
        $('fecha').value = c.FECHA_COMUNICACION ? new Date(c.FECHA_COMUNICACION).toISOString().slice(0, 10) : fechaHoy();
        $('asunto').value = c.ASUNTO || '';
        $('mensajeTexto').value = c.MENSAJE || '';
        $('destinatario').value = c.DESTINATARIO;
        $('nombreDestinatario').value = c.NOMBRE_DESTINATARIO || '';
        $('medio').value = c.MEDIO;
        $('estado').value = c.ESTADO;
        $('funcionario').value = c.FUNCIONARIO_RESPONSABLE || '';
        $('observaciones').value = c.OBSERVACIONES || '';
        abrirModal();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

async function guardar(evento) {
    evento.preventDefault();
    $('errorFormulario').textContent = '';

    const datos = {
        IDENTIFICACION_NINO: $('nino').value,
        TIPO: $('tipo').value,
        FECHA_COMUNICACION: $('fecha').value,
        ASUNTO: $('asunto').value.trim(),
        MENSAJE: $('mensajeTexto').value.trim(),
        DESTINATARIO: $('destinatario').value,
        NOMBRE_DESTINATARIO: $('nombreDestinatario').value.trim(),
        MEDIO: $('medio').value,
        ESTADO: $('estado').value,
        FUNCIONARIO_RESPONSABLE: $('funcionario').value.trim(),
        OBSERVACIONES: $('observaciones').value.trim()
    };

    try {
        const id = $('comunicacionId').value;
        await api(id ? `${API}/${id}` : API, {
            method: id ? 'PUT' : 'POST',
            body: JSON.stringify(datos)
        });
        cerrarModal();
        mostrarMensaje(id ? 'Comunicación actualizada correctamente.' : 'Comunicación registrada correctamente.');
        await cargarTodo();
    } catch (error) {
        $('errorFormulario').textContent = error.message;
    }
}

/* Eliminar: abre el modal de confirmación (reemplaza a confirm()) */

function eliminar(id) {
    const c = comunicaciones.find(x => String(x._id) === String(id));

    $('deleteName').textContent = c
        ? `${c.NOMBRE_NINO || c.IDENTIFICACION_NINO} — ${c.ASUNTO}`
        : '';

    idPorEliminar = id;
    modal('modalDelete', true);
}

async function confirmarEliminar(evento) {
    evento.preventDefault();

    const id = idPorEliminar;

    modal('modalDelete', false);

    try {
        await api(`${API}/${id}`, { method: 'DELETE' });
        mostrarMensaje('Comunicación eliminada correctamente.');
        await cargarTodo();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

function esc(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
}