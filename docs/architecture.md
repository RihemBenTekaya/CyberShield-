# Architecture Technique — CyberShield

## 1. Vue d'ensemble

CyberShield suit exactement l'architecture imposée par le cahier des charges (Dr. Gontara, SoA et Microservices 2025-26) :

- **Client** ↔ **API Gateway** : HTTP/1.1, REST (JSON) + GraphQL (JSON)
- **API Gateway** ↔ **Microservices** : gRPC sur HTTP/2 avec Protobuf
- **Inter-services** (async) : Apache Kafka
- **Base de données** : SQLite3 (SQL) pour Auth + Threat, RxDB (NoSQL) pour Alert + Report

## 2. Flux de données — Scénario Brute Force

```
1. Attaquant envoie POST /api/auth/login (x5 en 60s)
2. API Gateway reçoit la requête REST
3. API Gateway appelle Auth Service via gRPC (AuthService.Login)
4. Auth Service:
   - Vérifie credentials dans SQLite3 → FAIL
   - Insère login_attempt dans SQLite3
   - Publie événement Kafka sur topic "login.failed"
5. API Gateway retourne 401 au client
6. [ASYNC] Threat Service consomme "login.failed"
   - Applique règle brute force (sliding window 60s)
   - Détecte: 5 tentatives en 58s → BRUTE FORCE
   - Insère incident dans SQLite3
   - Publie événement Kafka sur topic "threat.detected"
7. [ASYNC] Alert Service consomme "threat.detected"
   - Crée alerte severity=HIGH dans RxDB
   - Publie événement Kafka sur topic "alert.created"
8. [ASYNC] Report Service consomme "alert.created"
   - Met à jour rapport journalier dans RxDB
   - Ajoute point à la timeline
9. Dashboard React interroge via GraphQL (toutes les 10s)
   → L'alerte apparaît dans le dashboard
```

## 3. gRPC — Contrats de service

Tous les fichiers .proto sont dans `/proto/`. Chaque microservice expose un serveur gRPC. L'API Gateway contient les clients gRPC correspondants (`/api-gateway/src/grpc/clients.js`).

La communication gRPC est toujours :
- **unary** (requête/réponse simple)
- non-authentifiée au niveau gRPC (l'authentification est faite au niveau Gateway via JWT)
- sur port dédié par service (50051, 50052, 50053, 50054)

## 4. Kafka — Design événementiel

Les topics Kafka découplent les services. Avantages :
- Si Alert Service est down, les incidents continuent à être détectés
- Si Report Service est down, les alertes continuent à être créées
- Chaque service peut évoluer indépendamment

Topics avec `auto.create.topics.enable=true` en dev.

## 5. Bases de données

| Service | DB | Type | Justification |
|---|---|---|---|
| Auth | SQLite3 | SQL | Relations users/attempts, requêtes SQL complexes |
| Threat | SQLite3 | SQL | Index sur ip/type/date pour filtrage |
| Alert | RxDB | NoSQL | Documents flexibles, requêtes réactives |
| Report | RxDB | NoSQL | Agrégations en mémoire, structure variable |
