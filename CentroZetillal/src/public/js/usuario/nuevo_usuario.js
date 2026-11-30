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
    var form = document.getElementById('formNuevaUsuario');
    form.addEventListener('submit', async function (event) {
        event.preventDefault();
        var datos = Object.fromEntries(new FormData(form));
        datos.FECHA_REGISTRO = new Date().toISOString();
        var boton = form.querySelector('button[type="submit"]');
        boton.disabled = true;
        try {
            await solicitar(API_URL, 'POST', datos);
            mostrarAlerta('success', 'Registro guardado correctamente.');
            setTimeout(function () { window.location.href = '/usuario'; }, 600);
        } catch (err) { mostrarAlerta('error', 'No se pudo guardar el registro.'); boton.disabled = false; }
    });
})();
