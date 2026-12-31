# Base de datos local

Desde `backend`, ejecuta `yarn dev`. El comando inicia MariaDB, crea
`gavic_db` si falta y arranca el backend con Nodemon.

Los archivos de datos se guardan en `backend/DB/data`. Esa carpeta se excluye
de Git. El esquema versionado está en `schema.sql`. Los ejemplos del catálogo
se insertan únicamente cuando sus identificadores aún no existen.

La instalación local de XAMPP aporta los ejecutables de MariaDB. No hace falta
abrir el panel de XAMPP. Si están en otra ubicación, configura
`XAMPP_MYSQL_DIR`, o bien `MYSQLD_PATH` y `MYSQL_INSTALL_DB_PATH`.

El puerto de la base se configura con `DB_PORT` en `.env.development`
(`3307` por defecto). El puerto HTTP se configura con `PORT`.
Al finalizar el comando, se solicita el cierre de la instancia que inició
el proyecto. Una instancia existente del mismo directorio se reutiliza.

El catálogo y sus pujas se conservan en MariaDB durante el desarrollo.
Las actividades recientes de la interfaz siguen manteniéndose en memoria.
