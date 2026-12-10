# RonalTech multi-dispositivo

## Iniciar el servidor

Desde esta carpeta ejecuta:

```powershell
npm start
```

El sistema quedará disponible en:

```text
http://localhost:8000
```

La base central se guarda en `data/ronaltech.sqlite`.

## Acceder desde otro dispositivo en la misma Wi-Fi

1. Obtén la IPv4 de la computadora servidor con `ipconfig`.
2. Permite el puerto TCP `8000` en el Firewall de Windows cuando lo solicite.
3. Desde el teléfono u otra computadora abre:

```text
http://IP-DE-LA-COMPUTADORA:8000
```

Ejemplo: `http://192.168.1.100:8000`.

Todos los dispositivos que entren por esa dirección compartirán órdenes, clientes, inventario, pagos, usuarios y configuración mediante la base SQLite central.

## Publicarlo en Internet

Para uso fuera de la red local debes desplegar esta carpeta en un servidor con Node.js, asignarle un dominio y configurar HTTPS. Antes de hacerlo en producción se recomienda agregar autenticación del servidor, copias de seguridad automáticas y variables de entorno para proteger las credenciales.
