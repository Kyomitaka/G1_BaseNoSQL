(function () {
    'use strict';
    var API_URL = '/api/usuario';
    function mostrarAlerta(tipo, texto) {
        document.getElementById('alertSuccess').style.display = 'none';
        document.getElementById('alertError').style.display = 'none';
        var sufijo = tipo === 'success' ? 'Success' : 'Error';
        document.getElementById('msg' + sufijo).textContent = texto;
        document.getElementById('alert' + sufijo).style.display = 'flex';
    }
    async function solicitar(url, metodo, datos) {
        var opciones = {method: metodo};
        if (datos) { opciones.headers = {'Content-Type': 'application/json'}; opciones.body = JSON.stringify(datos); }
        var res = await fetch(url, opciones);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
    }
    var registros = [], pagina = 1, seleccionado = null;
    var campos = ["EMAIL", "USERNAME", "ROL"];
    var camposEdit = ["EMAIL", "USERNAME", "CONTRASENA"];
    var search = document.getElementById('searchInput');
    var perPage = document.getElementById('perPageSelect');
    var roleFilter = document.getElementById('roleFilter');
    function modal(id, abrir) {
        var el = document.getElementById(id);
        el.style.display = abrir ? 'flex' : 'none';
        el.setAttribute('aria-hidden', String(!abrir));
    }
    function boton(texto, clase, fn) {
        var b = document.createElement('button'); b.type = 'button'; b.className = clase; b.textContent = texto; b.addEventListener('click', fn); return b;
    }
    function botonIcono(titulo, clase, svgHtml, fn) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-action ' + clase;
        b.title = titulo;
        b.setAttribute('aria-label', titulo);
        b.innerHTML = svgHtml;
        b.addEventListener('click', fn);
        return b;
    }
    var svgEditar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    var svgRol = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
    var svgEliminar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

    function render() {
        var q = search.value.trim().toLowerCase();
        var lista = registros.filter(function (r) { return campos.some(function (k) { return String(r[k] || '').toLowerCase().includes(q); }) && (!roleFilter || !roleFilter.value || r.ROL === roleFilter.value); });
        var size = Number(perPage.value), pages = Math.max(1, Math.ceil(lista.length / size));
        pagina = Math.min(pagina, pages);
        var inicio = (pagina - 1) * size;
        var tbody = document.getElementById('tbody'); tbody.innerHTML = '';
        lista.slice(inicio, inicio + size).forEach(function (r) {
            var tr = document.createElement('tr');
            campos.forEach(function (k) { var td = document.createElement('td'); td.textContent = r[k] || '-'; tr.appendChild(td); });
            var td = document.createElement('td'); td.className = 'actions-cell';
            td.appendChild(botonIcono('Editar', 'btn-edit', svgEditar, function () { seleccionado = r; camposEdit.forEach(function (k) { document.getElementById('edit' + k).value = k === 'CONTRASENA' ? '' : (r[k] || ''); }); modal('modalEdit', true); }));
            td.appendChild(botonIcono('Asignar rol', 'btn-view', svgRol, function () { seleccionado = r; document.getElementById("roleValue").value = r.ROL || ""; modal("modalRole", true); }));
            td.appendChild(botonIcono('Eliminar', 'btn-cancelar', svgEliminar, function () { seleccionado = r; document.getElementById('deleteName').textContent = r.USERNAME; modal('modalDelete', true); }));
            tr.appendChild(td); tbody.appendChild(tr);
        });
        if (!lista.length) { var tr = tbody.insertRow(); var td = tr.insertCell(); td.colSpan = campos.length + 1; td.textContent = 'No se encontraron registros.'; }
        document.getElementById('paginationInfo').textContent = lista.length ? 'Mostrando ' + (inicio+1) + '–' + Math.min(inicio+size, lista.length) + ' de ' + lista.length : '0 registros';
        var btns = document.getElementById('paginationBtns'); btns.innerHTML = '';
        var prev = boton('‹', 'page-btn', function () { pagina--; render(); }); prev.disabled = pagina === 1; btns.appendChild(prev);
        btns.appendChild(boton(String(pagina), 'page-btn active', function () {}));
        var next = boton('›', 'page-btn', function () { pagina++; render(); }); next.disabled = pagina === pages; btns.appendChild(next);
    }
    async function cargar() {
        try { registros = await solicitar(API_URL, 'GET'); if (!Array.isArray(registros)) throw new Error('Respuesta inválida');
            document.getElementById('stat0').textContent = registros.length;
            ["Administrador", "Docente", "Encargado"].forEach(function (rol, i) { document.getElementById("stat" + (i+1)).textContent = registros.filter(function (r) { return r.ROL === rol; }).length; });
            render();
        } catch (err) { mostrarAlerta('error', 'No se pudieron cargar los registros.'); }
    }
    function guardar(formId, modalId, metodo, construir) {
        var form = document.getElementById(formId);
        form.addEventListener('submit', async function (event) {
            event.preventDefault(); if (!seleccionado) return;
            var b = form.querySelector('button[type="submit"]'); b.disabled = true;
            try { var peticion = construir(form); await solicitar(peticion.url, metodo, peticion.datos); modal(modalId, false); mostrarAlerta('success', 'Operación realizada correctamente.'); await cargar(); }
            catch (err) { modal(modalId, false); mostrarAlerta('error', 'No se pudo realizar la operación.'); } finally { b.disabled = false; }
        });
    }
    guardar('formEdit', 'modalEdit', 'PUT', function (form) { var datos = Object.fromEntries(new FormData(form)); if (!datos.CONTRASENA) delete datos.CONTRASENA; return {url: API_URL + '/' + encodeURIComponent(seleccionado._id), datos: datos}; });
    guardar('formDelete', 'modalDelete', 'DELETE', function () { return {url: API_URL + '/' + encodeURIComponent(seleccionado._id)}; });
    guardar("formRole", "modalRole", "PUT", function () { return {url: API_URL + "/" + encodeURIComponent(seleccionado.USERNAME) + "/rol", datos: {DESCRIPCION: document.getElementById("roleValue").value}}; });
    document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { modal(b.dataset.close, false); }); });
    document.querySelectorAll('.modal-backdrop').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) modal(m.id, false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach(function (m) { modal(m.id, false); }); });
    search.addEventListener('input', function () { pagina = 1; render(); });
    perPage.addEventListener('change', function () { pagina = 1; render(); });
    if (roleFilter) roleFilter.addEventListener('change', function () { pagina = 1; render(); });
    document.getElementById('refresh').addEventListener('click', cargar);
    cargar();
})();