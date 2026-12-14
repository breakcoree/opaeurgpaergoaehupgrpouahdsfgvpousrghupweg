# Деплой AvitoType

## Локально

Нужен Node.js 22.13 или новее. Проверено на 26.

```bash
npm ci
npm test
npm start
```

Проверка:

```bash
curl http://localhost:3000/api/health
```

Ожидается `{"status":"ok","db":"ok",...}`.

Исходный каталог восстанавливается командой `npm run reset`, копия базы делается командой `npm run backup` в `backups/`.

## Docker

```bash
docker compose up --build -d
docker compose logs -f app
```

Приложение доступно только на `http://127.0.0.1:3000`: compose публикует порт на loopback, наружу его не выставляем.

База и копии лежат в именованных volume `avitotype-data` и `avitotype-backups`. Это сделано специально: bind-mount на чистом Linux создаёт каталоги от root, а контейнер работает под пользователем `node` и не сможет писать в `/data`. Именованный volume наследует владельца каталога из образа.

Проверка:

```bash
docker compose ps
curl http://127.0.0.1:3000/api/health
```

Остановка:

```bash
docker compose down
```

В окружении сборки Docker не установлен. Файлы проверены статически, запуск `docker compose up` не выполнялся.

## Восстановление каталога в Docker

```bash
docker compose exec app node server/reset.js
```

Сервер видит volume `avitotype-data`, база возвращается к 11 позициям.

## Бэкап и восстановление

В Docker:

```bash
docker compose exec app node server/backup.js
docker compose cp app:/app/backups/avitotype-YYYYMMDD-HHMMSS.db ./backups/
```

Файл появится в `backups/` на хосте. Имя вида `avitotype-20261209-120000.db`.

Восстановление:

```bash
docker compose stop app
docker compose cp ./backups/avitotype-YYYYMMDD-HHMMSS.db app:/data/avitotype.db
docker compose run --rm app sh -c "rm -f /data/avitotype.db-wal /data/avitotype.db-shm"
docker compose start app
```

На хосте без Docker те же шаги с `data/avitotype.db`: остановить приложение, скопировать файл, удалить `-wal` и `-shm`, запустить снова.

## VPS с Nginx

1. Поставить Docker и Docker Compose.
2. Скопировать репозиторий на сервер.
3. Запустить `docker compose up --build -d`.
4. Поставить Nginx и взять за основу `deploy/nginx.conf.example`.
5. Заменить `example.com` на домен, проверить `nginx -t`, перезагрузить Nginx.
6. Выпустить TLS через certbot:

```bash
sudo certbot --nginx -d example.com -d www.example.com
```

В примере конфигурации уже есть закомментированный блок 443, который certbot дополнит сертификатами.

7. Закрыть порт 3000 снаружи, оставить только 80 и 443:

```bash
sudo ufw allow 'Nginx Full'
```

Docker публикует `127.0.0.1:3000`, поэтому приложение не торчит наружу мимо Nginx.

## Обновление

```bash
git pull
docker compose up --build -d
```

Проверить `docker compose ps` и `curl http://127.0.0.1:3000/api/health`.

## Логи и проблемы

- Логи: `docker compose logs -f app`.
- Healthcheck: `docker compose ps`, затем `curl http://127.0.0.1:3000/api/health`.
- Порт занят: изменить `ports` в `docker-compose.yml`.
- 502 от Nginx: проверить, что контейнер поднят и `proxy_pass` смотрит на `127.0.0.1:3000`.
- Права на базу: используется именованный volume, не bind-mount. Если меняете на bind-mount, создайте каталог заранее и выставьте владельца uid 1000.
- CI: `.github/workflows/ci.yml` запускает `npm ci` и `npm test` на Node 24. Зелёный прогон возможен после пуша в GitHub; в текущем окружении удалённого репозитория нет.
