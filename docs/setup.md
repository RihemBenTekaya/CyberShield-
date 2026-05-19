# Guide d'installation et d'exécution — CyberShield

## Prérequis

- **Node.js** >= 20.x (`node --version`)
- **npm** >= 10.x (`npm --version`)
- **Docker** >= 24.x (`docker --version`)
- **Docker Compose** >= 2.x (`docker compose version`)

---

## Installation rapide (Docker Compose)

```bash
# Cloner le projet
git clone https://github.com/votre-org/cybershield.git
cd cybershield

# Démarrer tout (Kafka + 4 services + Gateway + Dashboard)
docker-compose up --build -d

# Vérifier que tout tourne
docker-compose ps

# Voir les logs en temps réel
docker-compose logs -f

# Arrêter
docker-compose down
```

**URLs après démarrage :**
- API Gateway REST : http://localhost:4000/api
- GraphQL Playground : http://localhost:4000/graphql
- Dashboard React : http://localhost:3000
- Health check : http://localhost:4000/health

---

## Installation manuelle (développement)

### Étape 1 — Démarrer Kafka

```bash
# Option A — Docker uniquement pour Kafka
docker run -d \
  --name cybershield-kafka \
  -p 2181:2181 \
  -p 9092:9092 \
  -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092 \
  -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 \
  -e KAFKA_AUTO_CREATE_TOPICS_ENABLE=true \
  confluentinc/cp-kafka:7.4.0
```

### Étape 2 — Installer les dépendances

```bash
npm run install:all
# ou manuellement :
cd auth-service    && npm install && cd ..
cd threat-service  && npm install && cd ..
cd alert-service   && npm install && cd ..
cd report-service  && npm install && cd ..
cd api-gateway     && npm install && cd ..
cd dashboard       && npm install && cd ..
```

### Étape 3 — Variables d'environnement

Chaque service utilise des valeurs par défaut. Pour personnaliser, créer un `.env` dans chaque dossier :

```env
# auth-service/.env
GRPC_PORT=50051
JWT_SECRET=cybershield_secret_2025
KAFKA_BROKER=localhost:9092

# threat-service/.env
GRPC_PORT=50052
KAFKA_BROKER=localhost:9092

# alert-service/.env
GRPC_PORT=50053
KAFKA_BROKER=localhost:9092

# report-service/.env
GRPC_PORT=50054
KAFKA_BROKER=localhost:9092

# api-gateway/.env
PORT=4000
JWT_SECRET=cybershield_secret_2025
AUTH_SERVICE_URL=localhost:50051
THREAT_SERVICE_URL=localhost:50052
ALERT_SERVICE_URL=localhost:50053
REPORT_SERVICE_URL=localhost:50054
```

### Étape 4 — Démarrer les services (5 terminaux)

```bash
# Terminal 1
cd auth-service && npm start

# Terminal 2
cd threat-service && npm start

# Terminal 3
cd alert-service && npm start

# Terminal 4
cd report-service && npm start

# Terminal 5
cd api-gateway && npm start

# Terminal 6
cd dashboard && npm start
```

### Étape 5 — Tester

```bash
# Test de santé
curl http://localhost:4000/health

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'

# Simuler une attaque brute force
node scripts/simulate.js brute_force

# Vérifier les menaces détectées (avec token)
curl http://localhost:4000/api/threats \
  -H "Authorization: Bearer <TOKEN>"
```

---

## Vérification du pipeline Kafka

Ouvrir deux terminaux côte à côte pour voir Kafka en action :

```bash
# Terminal A — Logs Threat Service
docker-compose logs -f threat-service

# Terminal B — Simuler une attaque
node scripts/simulate.js brute_force
```

Vous devriez voir dans Terminal A :
```
[Kafka] Processing event: login.failed from 10.10.10.99
[Threat] BRUTE FORCE DETECTED: 5 fails in 58s
[Kafka] Published threat.detected: brute_force (uuid...)
```

---

## Dépannage

| Problème | Solution |
|---|---|
| `ECONNREFUSED 9092` | Kafka n'est pas démarré. Lancer le container Kafka |
| `ECONNREFUSED 50051` | Auth Service n'est pas démarré |
| `Cannot find module 'better-sqlite3'` | `cd auth-service && npm install` |
| GraphQL renvoie `null` | Vérifier que tous les services sont up avec `curl localhost:4000/health` |
| RxDB error on startup | Normal — RxDB initialise en mémoire, ignorer les warnings dev-mode |
