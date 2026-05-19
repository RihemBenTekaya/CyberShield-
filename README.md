# CyberShield — Intelligent Cybersecurity Incident Detection Platform

> Mini-projet Microservices — SoA et Microservices — Dr. Salah Gontara 

## Description

CyberShield est une plateforme de détection d'incidents de cybersécurité inspirée des systèmes SIEM (Security Information and Event Management). Elle surveille les tentatives d'authentification, détecte les comportements suspects par règles, génère des alertes en temps réel et produit des rapports analytiques.

---

##  Architecture

```
Client (React Dashboard)
        │  HTTP/1.1 · REST & GraphQL · JSON
        ▼
┌─────────────────────┐
│     API Gateway     │  :4000
│  REST + GraphQL     │
│  JWT Middleware     │
└─────────────────────┘
    │      │      │      │
    │ gRPC │ gRPC │ gRPC │ gRPC   (HTTP/2 · Protobuf)
    ▼      ▼      ▼      ▼
┌────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐
│  Auth  │ │  Threat    │ │   Alert    │ │   Report   │
│Service │ │ Detection  │ │  Service   │ │  Service   │
│ :50051 │ │  :50052    │ │  :50053   │ │  :50054   │
│SQLite3 │ │  SQLite3   │ │   RxDB    │ │   RxDB    │
└────────┘ └────────────┘ └────────────┘ └────────────┘
     │            │  ▲          │  ▲           ▲
     │         Kafka │       Kafka │        Kafka│
     │            ▼  │          ▼  │           │
     └──────► Kafka Broker ◄────────────────────┘
              login.failed → threat.detected → alert.created
```

### Technologies
| Couche | Technologie |
|---|---|
| Runtime | Node.js 20 |
| API Gateway ↔ Services | **gRPC** (HTTP/2 + Protobuf) |
| Client ↔ Gateway | **REST** + **GraphQL** (Apollo Server 4) |
| Événements async | **Apache Kafka** (KafkaJS) |
| Auth | JWT (jsonwebtoken) |
| DB SQL | **SQLite3** (better-sqlite3) |
| DB NoSQL | **RxDB** (In-Memory storage) |
| Frontend | React 18 + Recharts |
| Conteneurisation | Docker + Docker Compose |

---

## Structure du projet

```
cybershield/
├── proto/                    # Contrats gRPC (.proto files)
│   ├── auth.proto
│   ├── threat.proto
│   ├── alert.proto
│   └── report.proto
├── api-gateway/              # Point d'entrée REST + GraphQL + gRPC clients
├── auth-service/             # Inscription, login, JWT, SQLite3
├── threat-service/           # Détection par règles, SQLite3, Kafka consumer/producer
├── alert-service/            # Création alertes, RxDB, Kafka consumer/producer
├── report-service/           # Agrégation stats, RxDB, Kafka consumer
├── dashboard/                # React SPA avec sidebar + pages
├── scripts/                  # simulate.js — simulateur d'attaques CLI
├── docs/                     # Documentation technique
└── docker-compose.yml        # Orchestration complète
```

---

##  Installation & Démarrage

### Prérequis
- Node.js 20+
- Docker + Docker Compose
- Git

## Docker Compose 

# Démarrer Kafka + tous les services
docker-compose up --build -d

# Vérifier que tout tourne
docker-compose ps

# Accès
# API Gateway : http://localhost:4000
# GraphQL Playground : http://localhost:4000/graphql
# Dashboard React : http://localhost:3000
```



---

##  Comptes par défaut

| Utilisateur | Mot de passe | Rôle |
|---|---|---|
| `admin` | `Admin@123` | admin |

---

##  API REST — Endpoints

### Auth
| Méthode | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | ✗ | Créer un compte |
| POST | `/api/auth/login` | ✗ | Se connecter, retourne JWT |
| GET | `/api/auth/me` | ✓ | Profil de l'utilisateur |
| GET | `/api/auth/attempts/:userId` | ✓ | Historique connexions |

### Threats
| Méthode | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/threats` | ✓ | Liste incidents (filtres: type, from, to) |
| GET | `/api/threats/stats` | ✓ | Statistiques par type |
| GET | `/api/threats/:id` | ✓ | Détail d'un incident |

### Alerts
| Méthode | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/alerts` | ✓ | Liste alertes (filtres: severity, status) |
| GET | `/api/alerts/stats` | ✓ | Statistiques alertes |
| GET | `/api/alerts/:id` | ✓ | Détail d'une alerte |
| PATCH | `/api/alerts/:id/status` | ✓ | Mettre à jour le statut |

### Reports
| Méthode | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/reports/stats` | ✓ | Statistiques dashboard |
| GET | `/api/reports/top-threats` | ✓ | Top IPs menaçantes |
| GET | `/api/reports/timeline` | ✓ | Timeline des événements |
| GET | `/api/reports/:period/:date` | ✓ | Rapport daily/weekly |

---

##  GraphQL — Requêtes principales

```graphql
# Dashboard complet
query {
  dashboardStats {
    totalThreats highSeverity mediumSeverity lowSeverity openAlerts
    byType { type count }
  }
}

# Alertes HIGH ouvertes
query {
  alerts(severity: HIGH, status: OPEN, limit: 10) {
    id title message severity status createdAt
  }
}

# Incidents brute force
query {
  incidents(type: brute_force, limit: 20) {
    id type sourceIp description detectedAt
  }
}

# Rapport journalier
query {
  report(period: daily, date: "2025-05-14") {
    total byType { type count } bySeverity { severity count }
  }
}

# Fermer une alerte
mutation {
  updateAlertStatus(id: "alert-id", status: RESOLVED) {
    id status
  }
}
```

---

##  Kafka — Topics et événements

| Topic | Producer | Consumer | Déclencheur |
|---|---|---|---|
| `login.failed` | Auth Service | Threat Service | Chaque login raté |
| `threat.detected` | Threat Service | Alert Service | Incident détecté |
| `alert.created` | Alert Service | Report Service | Nouvelle alerte |

---

##  Règles de détection

| Règle | Condition | Type | Sévérité |
|---|---|---|---|
| Brute Force | 5+ échecs en 60s depuis même IP | `brute_force` | HIGH |
| Rapid Fire | 3+ échecs en 10s | `brute_force` | HIGH |
| IP Inconnue | IP jamais vue + 2+ tentatives | `suspicious_ip` | MEDIUM |
| Phishing | Mot-clé détecté dans payload | `phishing` | MEDIUM |
| Privilege | Accès /admin par rôle user | `privilege` | HIGH |

---




