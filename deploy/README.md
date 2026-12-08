# Деплой AvitoType

## Локально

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

## Docker

```bash
docker compose up --build -d
docker compose logs -f app
```

Приложение: `http://localhost:3000`. База: `./data/avitotype.db`. Копии: `./backups`.

Остановка:

```bash
docker compose down
```

Проверка контейнера:

```bash
docker compose ps
curl http://localhost:3000/api/health
```

В окружении сборки Docker не установлен. Файлы проверены статически, запуск `docker compose up` не выполнялся.

## Сброс демо

Остановить приложение, затем:

```bash
npm run reset
```

Сервер запускается с тем же `DB_PATH`, поэтому видит восстановленные данные. Если база лежит в `./data/avitotype.db` (по умолчанию), дополнительных переменных не нужно.

## Бэкап и восстановление

На хосте:

```bash
npm run backup
```

Файл появится в `backups/avitotype-YYYYMMDD-HHMMSS.db`.

В контейнере:

```bash
docker compose exec app node server/backup.js
```

Каталог `/app/backups` примонтирован к `./backups`.

Восстановление:

1. Остановить приложение.
2. Скопировать нужный файл в `data/avitotype.db`.
3. Удалить `data/avitotype.db-wal` и `data/avitotype.db-shm`, если они остались.
4. Запустить приложение.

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

7. Закрыть порт 3000 снаружи, оставить только 80 и 443:

```bash
sudo ufw allow 'Nginx Full'
```

Node слушает `127.0.0.1:3000` через проброс compose. Наружу отдаёт только Nginx.

## Обновление

```bash
git pull
docker compose up --build -d
```

Проверить `docker compose ps` и `curl http://localhost:3000/api/health`.

## Логи и проблемы

- Логи: `docker compose logs -f app`.
- Healthcheck: `docker compose ps`, затем `curl http://localhost:3000/api/health`.
- Порт занят: изменить `ports` в `docker-compose.yml`.
- База не пишется: проверить права на `./data`, контейнер работает под пользователем `node`.
- 502 от Nginx: проверить, что контейнер поднят и `proxy_pass` смотрит на `127.0.0.1:3000`.
- CI: `.github/workflows/ci.yml` запускает `npm ci` и `npm test` на Node 24. Зелёный прогон возможен после пуша в GitHub; в текущем окружении удалённого репозитория нет.
